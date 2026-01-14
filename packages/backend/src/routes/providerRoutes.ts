import express from 'express';
import { Router } from 'express';
import { prisma } from '@/lib/prisma';
import { isLocalProvider } from '@/lib/provider-utils';
import { ProviderModel, ProviderSetting, ModelType } from '@prisma/client';

const router: Router = express.Router();

// Get all provider settings
router.get('/', async (req, res) => {
  try {
    const providers = await prisma.providerSetting.findMany({
      orderBy: { provider: 'asc' },
      include: {
        models: true,
      },
    });

    res.json({
      success: true,
      data: providers
    });
  } catch (error) {
    console.error('Failed to get provider settings:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get provider settings'
    });
  }
});

// Get provider by ID
router.get('/:id', async (req, res) => {
  try {
    const provider = await prisma.providerSetting.findUnique({
      where: { id: req.params.id },
    });
    
    if (!provider) {
      return res.status(404).json({
        success: false,
        error: 'Provider not found'
      });
    }
    
    res.json({
      success: true,
      data: provider
    });
  } catch (error) {
    console.error('Failed to get provider:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get provider'
    });
  }
});

// Get provider model by combined ID (provider:model)
router.get('/model/combined/:combinedId', async (req, res) => {
  const combinedId = req.params.combinedId;
  const parts = combinedId.split(':');
  
  if (parts.length !== 2) {
    return res.status(400).json({
      success: false,
      error: 'Invalid provider model ID format'
    });
  }
  
  const [providerName, modelName] = parts;
  
  try {
    const provider = await prisma.providerSetting.findFirst({
      where: { provider: providerName },
      include: {
        models: {
          where: { name: modelName }
        }
      }
    });

    if (!provider || provider.models.length === 0) {
      return res.status(404).json({
        success: false,
        error: `Provider model not found: ${combinedId}`
      });
    }

    res.json({
      success: true,
      data: { provider, model: provider.models[0] }
    });
  } catch (error) {
    console.error('Error getting provider model:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get provider model'
    });
  }
});

// Get provider model by model ID
router.get('/model/:modelId', async (req, res) => {
  try {
    const model = await prisma.providerModel.findUnique({
      where: { id: req.params.modelId },
      include: { providerSetting: true }
    });
    
    if (!model) {
      return res.status(404).json({
        success: false,
        error: 'Model not found'
      });
    }
    
    res.json({
      success: true,
      data: { provider: model.providerSetting, model }
    });
  } catch (error) {
    console.error('Error getting provider model:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get provider model'
    });
  }
});

// Get provider models
router.get('/:providerId/models', async (req, res) => {
  try {
    const models = await prisma.providerModel.findMany({
      where: { providerId: req.params.providerId },
      orderBy: { name: 'asc' }
    });
    
    res.json({
      success: true,
      data: models
    });
  } catch (error) {
    console.error('Error getting provider models:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get provider models'
    });
  }
});

// Get provider models by type
router.get('/:providerId/models/:type', async (req, res) => {
  try {
    const type = req.params.type as ModelType;
    const models = await prisma.providerModel.findMany({
      where: { 
        providerId: req.params.providerId,
        type
      },
      orderBy: { name: 'asc' }
    });
    
    res.json({
      success: true,
      data: models
    });
  } catch (error) {
    console.error('Error getting provider models by type:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get provider models by type'
    });
  }
});

// Get default provider and model
router.get('/default/model', async (req, res) => {
  try {
    // First try to find a provider marked as default
    let defaultProvider = await prisma.providerSetting.findFirst({
      where: { isDefault: true },
      include: {
        models: {
          where: { type: 'llm' },
          orderBy: { name: 'asc' }
        }
      }
    });

    // If no default provider, get the first enabled provider
    if (!defaultProvider) {
      defaultProvider = await prisma.providerSetting.findFirst({
        where: { isEnabled: true },
        include: {
          models: {
            where: { type: 'llm' },
            orderBy: { name: 'asc' }
          }
        }
      });
    }

    if (!defaultProvider) {
      return res.status(404).json({
        success: false,
        error: 'No enabled provider found'
      });
    }

    // Find default model or first model
    let defaultModel = defaultProvider.models.find(m => m.isDefault === true);
    
    // If no default model, use the first one
    if (!defaultModel && defaultProvider.models.length > 0) {
      defaultModel = defaultProvider.models[0];
    }

    if (!defaultModel) {
      return res.status(404).json({
        success: false,
        error: 'No models found for the provider'
      });
    }

    res.json({
      success: true,
      data: { provider: defaultProvider, model: defaultModel }
    });
  } catch (error) {
    console.error('Error getting default provider and model:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get default provider and model'
    });
  }
});

// Update provider configuration
router.put('/:id', async (req, res) => {
  try {
    const { apiKey, apiEndpoint, isEnabled } = req.body;
    
    const updatedProvider = await prisma.providerSetting.update({
      where: { id: req.params.id },
      data: {
        apiKey,
        apiEndpoint,
        isEnabled
      }
    });
    
    res.json({
      success: true,
      data: updatedProvider
    });
  } catch (error) {
    console.error('Error updating provider config:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update provider configuration'
    });
  }
});

// Check if provider is configured
router.get('/:id/configured', async (req, res) => {
  try {
    const provider = await prisma.providerSetting.findUnique({
      where: { id: req.params.id }
    });

    if (!provider) {
      return res.status(404).json({
        success: false,
        error: 'Provider not found'
      });
    }
    
    // For local providers, check if they're installed
    if (isLocalProvider(provider.provider)) {
      const isConfigured = provider.isInstalled === true;
      return res.json({
        success: true,
        data: isConfigured
      });
    }
    
    // For API providers, check if they have an API key
    const isConfigured = !!provider.apiKey;
    res.json({
      success: true,
      data: isConfigured
    });
  } catch (error) {
    console.error('Error checking if provider is configured:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to check if provider is configured'
    });
  }
});

export default router; 