import { ProviderModel, ProviderSetting, ModelType } from '@prisma/client';
import { LLMProviderEnum } from '@/config/llm-config';
import { isLocalProvider } from '@/lib/provider-utils';
import { checkOllamaInstallation } from '@/lib/ollama-utils';
import { ProviderWithModels } from '@/types/provider';

export async function checkLocalInstalledProviders(providers: ProviderWithModels[]) {
  const results = await Promise.all(providers.map(async providerSetting => {
    if (isLocalProvider(providerSetting)) {
      try {
        // 检查 Ollama 服务是否可用
        const response = await checkOllamaInstallation(providerSetting);
        if (response.installed) {
          // 获取已安装的模型列表并与现有模型合并
          const installedModels = response.models.map(model => model.name);
          const mergedModels = providerSetting.models.map(existingModel => ({
            ...existingModel,
            isInstalled: installedModels.includes(existingModel.name)
          }));

          // Add any new models from response that don't exist in database
          const newModels = response.models
            .filter(model => !mergedModels.some(m => m.name === model.name))
            .map(model => ({
              id: Math.ceil(Math.random()*1000000), // This will be set by the database
              name: model.name,
              createdAt: new Date(),
              updatedAt: new Date(),
              displayName: model.name,
              description: null,
              type: 'llm' as ModelType,
              modelArgs: { contextLength: null },
              pricing: null,
              providerId: providerSetting.id,
              isDefault: null,
              isInstalled: true
            }));

          return {
            ...providerSetting,
            isInstalled: true,
            models: [...mergedModels, ...newModels]
          };
        }
      } catch (error) {
        console.error('Failed to check Ollama availability:', error);
      }
    }
    return providerSetting;
  }));

  return results;
}
