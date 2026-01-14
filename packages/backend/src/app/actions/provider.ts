'use server';

import { prisma } from '@/lib/prisma';
import { createSuccessResponse, createErrorResponse } from '@/lib/response-handler';
import { ProviderModel, ProviderSetting, ModelType } from '@prisma/client';

import { isLocalProvider } from '@/lib/provider-utils';
import { S } from 'ollama/dist/shared/ollama.67ec3cf9';

export type ProviderSettingResponse = {
  success: boolean;
  data: (ProviderSetting & {
    models: ProviderModel[];
  })[];
  error?: string;
};

export async function getProviderSettings(): Promise<ProviderSettingResponse> {
  try {
    const providers = await prisma.providerSetting.findMany({
      orderBy: { provider: 'asc' },
      include: {
        models: true,
      },
    });

    return {
      success: true,
      data: providers
    };

  } catch (error) {
    console.error('Failed to get provider settings:', error);
    return {
      success: false,
      data: [],
      error: 'Failed to get provider settings'
    };
  }
}

export async function getProviderById(id: string) {
  const provider = await prisma.providerSetting.findUnique({
    where: { id },
  });
  return createSuccessResponse(provider);
}

// Utility function to parse provider and model name from a combined string
function parseProviderModelId(combinedId: string): { providerName: string; modelName: string } | null {
  if (!combinedId) return null;
  const parts = combinedId.split(':');
  if (parts.length !== 2) return null;
  return {
    providerName: parts[0],
    modelName: parts[1]
  };
}

export async function getProviderModelByCombinedId(combinedId: string) {
  const parsed = parseProviderModelId(combinedId);
  if (!parsed) {
    return createErrorResponse('Invalid provider model ID format');
  }

  const { providerName, modelName } = parsed;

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
      return createErrorResponse(`Provider model not found: ${combinedId}`);
    }

    return createSuccessResponse({ provider, model: provider.models[0] });
  } catch (error) {
    console.error('Error getting provider model:', error);
    return createErrorResponse('Failed to get provider model');
  }
}

export async function getProviderModelByModelId(modelId: string) {
  const model = await prisma.providerModel.findUnique({
    where: { id: modelId },
    include: { providerSetting: true }
  });
  
  if (!model) return createErrorResponse('Model not found');
  return createSuccessResponse({ provider: model.providerSetting, model });
}

export async function getProviderModelByModelName(providerModelName: string) {
  const model = await prisma.providerModel.findUnique({
    where: { name: providerModelName },
    include: { providerSetting: true }
  });
  
  if (!model) {
    return createErrorResponse(`Model not found: ${providerModelName}`);
  }
  
  return createSuccessResponse({ 
    provider: model.providerSetting, 
    model 
  });
}

export async function getProviderModels(provider: ProviderSetting) {
  try {
    const models = await prisma.providerModel.findMany({
      where: { providerId: provider.id },
      orderBy: { name: 'asc' }
    });
    
    return createSuccessResponse(models);
  } catch (error) {
    console.error('Error getting provider models:', error);
    return createErrorResponse('Failed to get provider models');
  }
}

export async function getDefaultProviderAndModel() {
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
      return createErrorResponse('No enabled provider found');
    }

    // Find default model or first model
    let defaultModel = defaultProvider.models.find(m => m.isDefault === true);
    
    // If no default model, use the first one
    if (!defaultModel && defaultProvider.models.length > 0) {
      defaultModel = defaultProvider.models[0];
    }

    if (!defaultModel) {
      return createErrorResponse('No models found for the provider');
    }

    return createSuccessResponse({ provider: defaultProvider, model: defaultModel });
  } catch (error) {
    console.error('Error getting default provider and model:', error);
    return createErrorResponse('Failed to get default provider and model');
  }
}

export async function getProviderModelsByType(provider: ProviderSetting, type: ModelType) {
  try {
    const models = await prisma.providerModel.findMany({
      where: { 
        providerId: provider.id,
        type
      },
      orderBy: { name: 'asc' }
    });
    
    return createSuccessResponse(models);
  } catch (error) {
    return createErrorResponse('Failed to get provider models by type');
  }
}

export async function isProviderConfigured(providerId: string, localInstalls: string[]): Promise<boolean> {
  try {
    const provider = await prisma.providerSetting.findUnique({
      where: { id: providerId }
    });

    if (!provider) return false;
    
    // For local providers, check if they're installed
    if (isLocalProvider(provider.provider)) {
      return provider.isInstalled === true || localInstalls.includes(provider.provider);
    }
    
    // For API providers, check if they have an API key
    return !!provider.apiKey;
  } catch (error) {
    console.error('Error checking if provider is configured:', error);
    return false;
  }
}

export async function updateProviderConfig(providerId: string, config: { apiKey?: string; apiEndpoint?: string; isEnabled?: boolean }) {
  try {
    const updatedProvider = await prisma.providerSetting.update({
      where: { id: providerId },
      data: {
        ...config
      }
    });
    
    return createSuccessResponse(updatedProvider);
  } catch (error) {
    console.error('Error updating provider config:', error);
    return createErrorResponse('Failed to update provider configuration');
  }
}

export async function hasOneProviderConfigured(allProviders: ProviderSetting[]) {
  for (const provider of allProviders) {
    if (isLocalProvider(provider.provider)) {
      if (provider.isInstalled) return true;
    } else {
      if (provider.apiKey) return true;
    }
  }
  return false;
}
