import { PrismaClient } from '@prisma/client';
import {
    LLMProviderEnum,
    modelConfig,
    type ProviderModelConfig
} from '../src/config/llm-config';

const prisma = new PrismaClient();

async function initializeProviders() {
    const providers = [];
    for (const [providerKey, config] of Object.entries(modelConfig)) {
        const provider = providerKey as LLMProviderEnum;
        const providerConfig = config as ProviderModelConfig;
        console.log(providerConfig);
        // Create or update provider
        const providerSetting = await prisma.providerSetting.upsert({
            where: { provider },
            update: {
                apiEndpoint: providerConfig.baseUrl || null,
                isEnabled: providerConfig.isEnabled,
                isLocal: providerConfig.isLocal,
            },
            create: {
                provider,
                apiEndpoint: providerConfig.baseUrl || null,
                isEnabled: providerConfig.isEnabled,
                isLocal: providerConfig.isLocal,
            },
        });

        providers.push({
            setting: providerSetting,
            config: providerConfig
        });
    }
    return providers;
}

async function initializeModels(providers: Array<{
    setting: any,
    config: ProviderModelConfig
}>) {
    for (const { setting: providerSetting, config: providerConfig } of providers) {
        // Create or update models for each provider
        for (const model of providerConfig.models) {
            const pricing = model.pricing ? JSON.stringify(model.pricing) : null;
            
            // Create modelArgs object with common LLM configuration parameters
            const modelArgs = {
                contextLength: model.dimensions,
                multimodal: model.multimodal || false,
                functionCalling: model.functionCalling || false,
                responseStructure: model.responseStructure || false,
                reasoning: model.reasoning || false,
                maxInputLength: model.maxInputLength,
            };
            
            await prisma.providerModel.upsert({
                where: {
                    name: model.name,
                },
                update: {
                    displayName: model.label || model.name,
                    description: `${model.label || model.name} - ${model.dimensions ? `Context: ${model.dimensions} tokens` : ''}`,
                    type: model.type === 'llm' ? 'llm' : 'embedding',
                    modelArgs: modelArgs as any,
                    pricing: pricing as any,
                    isDefault: model.isDefault,

                },
                create: {
                    name: model.name,
                    displayName: model.label || model.name,
                    description: `${model.label || model.name} - ${model.dimensions ? `Context: ${model.dimensions} tokens` : ''}`,
                    type: model.type === 'llm' ? 'llm' : 'embedding',
                    modelArgs: modelArgs as any,
                    pricing: pricing as any,
                    providerId: providerSetting.id,
                    isDefault: model.isDefault,
                },
            });
        }
    }
}

async function main() {
    // First initialize providers
    const providers = await initializeProviders();

    // Then initialize models using provider data
    await initializeModels(providers);

    console.log('Seed completed');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });