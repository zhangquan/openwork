'use server';

import { prisma } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import { createSuccessResponse, createErrorResponse } from '@/lib/error-handler';
import { ProviderModel, ProviderSetting, ModelType } from '@prisma/client';
import { LLMProviderEnum } from '@/config/llm-config';
import { Ollama } from 'ollama';
import { isLocalProvider } from '@/lib/provider-utils';
import { checkOllamaInstallation } from '@/lib/ollama-utils';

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

export async function getProviderById(id: number) {
  const provider = await prisma.providerSetting.findUnique({
    where: { id },
  });
  return createSuccessResponse(provider);
}



export async function getProviderModels(provider: ProviderSetting) {
  try {
    const providerSetting = await prisma.providerSetting.findUnique({
      where: { id: provider.id },
      include: {
        models: true,
      },
    });
    return createSuccessResponse(providerSetting?.models || []);
  } catch (error) {
    console.error('Failed to get provider models:', error);
    return createErrorResponse('Failed to get provider models');
  }
}

export async function getDefaultProviderAndModel() {
  try {
    // First try to find the first enabled provider
    let providers = await prisma.providerSetting.findMany({
      where: {
        isEnabled: true,
      },
      include: {
        models: {
          where: {
            type: 'llm'
          }
        }
      },
      orderBy: {
        id: 'asc'
      }
    });

    let provider = providers.find(p => p.isDefault) || providers[0];

    if (!provider) {
      return createErrorResponse('No enabled provider found');
    }

    // Find an enabled model for this provider
    const model = provider.models.find(m => m.isDefault) ?? provider.models[0];

    if (!model) {
      return createErrorResponse('No enabled model found for the provider');
    }

    return createSuccessResponse({
      provider,
      model
    });

  } catch (error) {
    console.error('Failed to get default provider and model:', error);
    return createErrorResponse('Failed to get default provider and model');
  }
}


export async function getProviderModelsByType(provider: ProviderSetting, type: ModelType) {
  const providerSetting = await prisma.providerSetting.findUnique({
    where: { id: provider.id },
    include: {
      models: { where: { type } },
    },
  });
  return createSuccessResponse(providerSetting?.models || []);
}
// 检查 provider 是否已配置
export async function isProviderConfigured(providerId: number,localInstalls:string[]): Promise<boolean> {
  try {
    const response = await getProviderById(providerId);
    const settings = response.data;
    if (!settings) return false;
    
    const providerSetting = settings;
    if (!providerSetting) return false;

    const hasRemoteConfig = Boolean(providerSetting.apiKey) && Boolean(providerSetting.apiEndpoint);
    const hasLocalConfig = isLocalProvider(providerSetting) && 
                         localInstalls.includes(providerSetting.provider) && 
                         Boolean(providerSetting.apiEndpoint);

    return hasRemoteConfig || hasLocalConfig;

  } catch (error) {
    console.error('Failed to check provider configuration:', error);
    return false;
  }
}



// 更新 provider 配置
export async function updateProviderConfig(providerId: number, config: { apiKey?: string; apiEndpoint?: string; isEnabled?: boolean }) {

  try {
    const result = await prisma.providerSetting.update({
      where: {
        id: providerId
      },
      data: config
    });
    
    return createSuccessResponse(result);
  } catch (error) {
    console.error('Failed to update provider configuration:', error);
    return createErrorResponse(error instanceof Error ? error.message : 'Failed to update provider configuration');
  }
}

export async function hasOneProviderConfigured(localInstalls?:string[]) {
  try {
    const response = await getProviderSettings();
    const settings = response.data;
    if (!settings) {
      return createErrorResponse('No provider settings found');
    }

    const installedProviders = localInstalls ?? 
      (await checkLocalInstalledProviders(settings)).map(p => p.provider);

    const hasConfigured = settings.some(setting => 
      setting.isEnabled && (
        setting.apiKey !== null || 
        (installedProviders?.includes(setting.provider) && setting.apiEndpoint)
      )
    );

    return createSuccessResponse(hasConfigured);
  } catch (error) {
    console.error('Failed to check provider configuration:', error);
    return createErrorResponse(error instanceof Error ? error.message : 'Failed to check provider configuration');
  }
}

export async function checkLocalInstalledProviders(providers: (ProviderSetting & { models: ProviderModel[] })[]): Promise<(ProviderSetting & { models: ProviderModel[] })[]> {
  const enabledProviders = providers.filter(p => p.isEnabled).map(p => p.provider as LLMProviderEnum);
  const providerStatuses: (ProviderSetting & { models: ProviderModel[] })[] = [];

  for (const providerSetting of providers) {
    if (providerSetting.isEnabled) {
      providerStatuses.push(providerSetting);
      continue;
    }

    if (isLocalProvider(providerSetting)) {
      try {
        // 检查 Ollama 服务是否可用
        const response = await checkOllamaInstallation(providerSetting);
        if (response.installed) {
          // 获取已安装的模型列表
          const models = response.models.map(model => ({
            id: 0, // This will be set by the database
            name: model.name,
            createdAt: new Date(),
            updatedAt: new Date(),
            displayName: model.name,
            description: null,
            type: 'llm' as ModelType,
            contextLength: null,
            pricing: null,
            providerId: providerSetting.id,
            isDefault: null,
            isInstalled: true
          }));

          providerStatuses.push({
            ...providerSetting,
            models
          });
        } else {
          providerStatuses.push({
            ...providerSetting,
            models: []
          });
        }
      } catch (error) {
        console.error('Failed to check Ollama availability:', error);
        providerStatuses.push({
          ...providerSetting,
          models: []
        });
      }
    } else {
      providerStatuses.push({
        ...providerSetting,
        models: []
      });
    }
  }

  revalidatePath('/initialize');
  return providerStatuses;
}
