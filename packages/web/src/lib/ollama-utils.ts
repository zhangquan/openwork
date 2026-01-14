'use server';


import { Ollama } from 'ollama';

import { ProviderSetting } from '@prisma/client';




interface OllamaModelStatus {
  name: string;
  installed: boolean;
  running: boolean;
}

interface OllamaInstallationStatus {
  installed: boolean;
  models: OllamaModelStatus[];
}

/**
 * Checks the installation status of Ollama and retrieves information about available models
 * @param provider - The provider settings containing the Ollama API endpoint
 * @returns Installation status, available models, embedding models, and recommended embedding model
 */
export async function checkOllamaInstallation(provider: ProviderSetting): Promise<OllamaInstallationStatus> {
  if (!provider.apiEndpoint || !provider.apiEndpoint.trim()) {
    return {
      installed: false,
      models: [],

    };
  }

  try {
    const ollamaClient = new Ollama({
      host: provider.apiEndpoint.trim(),
    });
    
    const result = await ollamaClient.list();
   
    const runningModels = await ollamaClient.ps();
    const installedModels = result.models || [];

    // Map installed models with installed and running status
    const models = installedModels.map(model => ({
      name: model.name,
      installed: true,
      running: !!runningModels.models.find(running => running.name === model.name)
    }));


    return {
      installed: true,
      models,

    };
  } catch (error) {
    console.error('Failed to check Ollama installation:', error);
    return {
      installed: false,
      models: [],
    };
  }
}