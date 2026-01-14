'use server'

import { prisma } from '@/lib/prisma'
import { Settings } from '@/types/settings'

import { getCurrentUser } from './user'
import { createErrorResponse, createSuccessResponse } from '@/lib/response-handler'
import { hasOneProviderConfigured, getProviderSettings } from './provider'

export async function saveInitialSettings() {
  try {
    // Create user first
    const user = await prisma.user.create({
      data: {
        username: 'admin',
        theme: 'light',
      }
    }) ;

    // Then create settings linked to user with default values
    const settings = await prisma.settings.create({
      data: {
        initialized: false,
        userId: user.id,
        vectorDb: 'Milvus',
        embeddingModelId: 'ollama:nomic-embed-text',
        llmModelId: 'ollama:qwen2.5:7b',
        chunkSize: 1000,
        overlap: 100,
        radius: 0.6,
        ragType: 'naiverag',
        speechModelId: null,
        transcriptionModelId: null
      }
    }) as Settings;
    return createSuccessResponse(settings);
  } catch (error) {
    console.error('Failed to save initial settings:', error);
    return createErrorResponse('Failed to save settings');
  }
}

export async function loadOrCreateInitializationSetting() {
  try {
    // Get or create settings and user
    let userData = await prisma.user.findFirst({
      include: {
        settings: true
      }
    });

    if (!userData) {
      // Create default user first
      return saveInitialSettings();
    }
    
    return createSuccessResponse(userData);
  } catch (error) {
    console.error('Failed to load or create initialization settings:', error);
    return createErrorResponse('Failed to load or create settings');
  }
}

export async function completeInitialization() {
  try {
    const currentUserResponse = await getCurrentUser();
    if (!currentUserResponse.success || !currentUserResponse.data) {
      return createErrorResponse('User not found');
    }
    const currentUser = currentUserResponse.data;

    const settings = await prisma.settings.findFirst({
      where: {
        userId: currentUser.settings?.userId || -1
      },
      include: {
        user: true
      }
    });
    
    if (!settings) {
      return createErrorResponse('Settings not found');
    }

    // Mark as initialized
    await prisma.settings.update({
      where: { id: settings.id },
      data: { initialized: true }
    });

    return createSuccessResponse(true);
  } catch (error) {
    console.error('Failed to complete initialization:', error);
    return createErrorResponse('Failed to complete initialization');
  }
}

export async function checkInitialization() {
  try {
    const currentUserResponse = await getCurrentUser();
    if (!currentUserResponse.success || !currentUserResponse.data) {
      return createErrorResponse('User not found');
    }
    const currentUser = currentUserResponse.data;

    const settings = await prisma.settings.findFirst({
      where: {
        userId: currentUser.settings?.userId || -1
      }
    });

    const init = Boolean(settings?.initialized)
    if (init === false) {
      return createErrorResponse('Settings not found');
    }
   
    return createSuccessResponse({ initialized: init });
  } catch (error) {
    console.error('Failed to check initialization status:', error);
    return createErrorResponse('Failed to check initialization status');
  }
} 


interface InitializationStepStatus {
  profileCompleted: boolean;
  providerCompleted: boolean;
  ragCompleted: boolean;
  preferencesCompleted: boolean;
  initialized: boolean;
  missingFields: string[];
}

export async function checkInitializationSteps() {
  try {
    const currentUserResponse = await getCurrentUser();
    if (!currentUserResponse.success || !currentUserResponse.data) {
      return createErrorResponse('User not found');
    }

    const currentUser = currentUserResponse.data;

    const settings = await prisma.settings.findFirst({
      where: {
        userId: currentUser.settings?.userId || -1
      },
      include: {
        user: true
      }
    });

    if (!settings) {
      return createErrorResponse('Settings not found');
    }

    const status: InitializationStepStatus = {
      profileCompleted: false,
      preferencesCompleted: false,
      providerCompleted: false,
      ragCompleted: false,
      initialized: Boolean(settings.initialized),
      missingFields: []
    };

    // Check Profile Step
    if (!settings.user?.username) {
      status.profileCompleted = false;
      status.missingFields.push('username');
    } else {
      status.profileCompleted = true;
    }

    // Check Preferences Step
    if (!settings.user?.theme) {
      status.preferencesCompleted = false;
      status.missingFields.push('theme');
    } else {
      status.preferencesCompleted = true;
    }

    // Check Provider Step
    if (!settings.llmModelId) {
      status.missingFields.push('LLM model');
    }
    if (!settings.embeddingModelId) {
      status.missingFields.push('embedding model');
    }
    
    // Get provider settings and check if at least one is configured
    const providerSettingsResponse = await getProviderSettings();
    status.providerCompleted = !!(await hasOneProviderConfigured(providerSettingsResponse.data));

    // Check RAG Configuration
    const requiredRagFields = {
      vectorDb: settings.vectorDb,
      chunkSize: settings.chunkSize,
      overlap: settings.overlap,
      radius: settings.radius,
      ragType: settings.ragType
    };

    for (const [field, value] of Object.entries(requiredRagFields)) {
      if (!value) {
        status.missingFields.push(field);
      }
    }
    
    status.ragCompleted = Object.values(requiredRagFields).every(value => value !== null && value !== undefined);

    return createSuccessResponse(status);
  } catch (error) {
    console.error('Failed to check initialization steps:', error);
    return createErrorResponse('Failed to check initialization steps');
  }
}
