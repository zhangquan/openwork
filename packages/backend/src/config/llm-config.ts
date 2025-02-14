// LLM Provider Enum
export enum LLMProviderEnum {
  OLLAMA = 'ollama',
  OPENAI = 'openai',
  ANTHROPIC = 'anthropic',
  GOOGLE = 'google',
  MISTRAL = 'mistral',
  AZURE = 'azure',
  BAIDU = 'baidu',
  ALIBABA = 'alibaba',
  MOONSHOT = 'moonshot',
  DEEPSEEK = 'deepseek',
  BAICHUAN = 'baichuan',
}

// Array of all providers
export const allProviders = Object.values(LLMProviderEnum);

// LLM Provider Types
export type LLMProvider = LLMProviderEnum;

// Model Types
export type ModelType = 'llm' | 'embedding';

// Model interface
export interface LLMModel {
  name: string;
  label?: string;
  dimensions?: number;
  maxInputLength?: number;
  type: ModelType;
  isEnabled?: boolean;
  pricing?: {
    input?: number;
    output?: number;
  };
  isDefault?: boolean;
}

export interface ProviderConfig {
  provider: string;
  apiEndpoint?: string;
  apiKey?: string;
  isEnabled: boolean;
}

// Provider configuration interface
export interface ProviderModelConfig {
  baseUrl: string;
  models: LLMModel[];
  isEnabled: boolean;
}

// Consolidated model configuration
export const modelConfig: Record<LLMProviderEnum, ProviderModelConfig> = {
  [LLMProviderEnum.OPENAI]: {
    baseUrl: process.env.OPENAI_API_BASE_URL || 'https://api.openai.com/v1',
    isEnabled:true,
    models: [
      { 
        name: 'gpt-4-turbo-preview', 
        label: 'GPT-4 Turbo', 
        dimensions: 128000,
        type: 'llm',
        pricing: { input: 0.01, output: 0.03 }
      },
      { 
        name: 'gpt-4', 
        label: 'GPT-4', 
        dimensions: 8192,
        type: 'llm',
        pricing: { input: 0.03, output: 0.06 }
      },
      { 
        name: 'gpt-3.5-turbo', 
        label: 'GPT-3.5 Turbo', 
        dimensions: 16385,
        type: 'llm',
        pricing: { input: 0.0015, output: 0.002 }
      },
      { 
        name: 'text-embedding-3-large', 
        label: 'Text Embedding 3 Large', 
        dimensions: 3072,
        maxInputLength: 8191,
        type: 'embedding',
        pricing: { input: 0.00013 }
      },
      { 
        name: 'text-embedding-3-small', 
        label: 'Text Embedding 3 Small', 
        dimensions: 1536,
        maxInputLength: 8191,
        type: 'embedding',
        pricing: { input: 0.00002 }
      },
      { 
        name: 'text-embedding-ada-002', 
        label: 'Text Embedding Ada 002', 
        dimensions: 1536,
        maxInputLength: 8191,
        type: 'embedding',
        pricing: { input: 0.0001 }
      },
    ],
  },
  [LLMProviderEnum.ANTHROPIC]: {  
    baseUrl: 'https://api.anthropic.com/v1',
    isEnabled:false,
    models: [
      { 
        name: 'claude-3-opus', 
        label: 'Claude 3 Opus', 
        dimensions: 200000,
        type: 'llm',
        pricing: { input: 0.015, output: 0.075 }
      },
      { 
        name: 'claude-3-sonnet', 
        label: 'Claude 3 Sonnet', 
        dimensions: 200000,
        type: 'llm',
        pricing: { input: 0.003, output: 0.015 }
      },
      { 
        name: 'claude-2.1', 
        label: 'Claude 2.1', 
        dimensions: 200000,
        type: 'llm',
        pricing: { input: 0.008, output: 0.024 }
      },
    ],
  },
  [LLMProviderEnum.OLLAMA]: {
    baseUrl: process.env.OLLAMA_HOST || 'http://localhost:11434',
    isEnabled:true,
    models: [
      //deepseek
      { 
        name: 'deepseek-r1:1.5b', 
        label: 'DeepSeek R1 1.5B', 
        dimensions: 32000,
        type: 'llm',
      },
      { 
        name: 'deepseek-r1:7b', 
        label: 'DeepSeek R1 7B', 
        dimensions: 32000,
        type: 'llm',
      },
      { 
        name: 'qwen2.5:1.5b', 
        label: 'Qwen2.5 1.5B', 
        dimensions: 32000,
        type: 'llm',
      },
      { 
        name: 'qwen2.5:3b', 
        label: 'Qwen2.5 3B', 
        dimensions: 32000,
        type: 'llm',
      },
      { 
        name: 'qwen2.5:7b', 
        label: 'Qwen2.5 7B', 
        dimensions: 32000,
        type: 'llm',
      },
      { 
        name: 'llama3.2:1b', 
        label: 'Llama 3.2 1B', 
        dimensions: 4096,
        type: 'llm',
      },
      { 
        name: 'llama3.2:3b', 
        label: 'Llama 3.2 3B', 
        dimensions: 4096,
        type: 'llm',
      },
      
      { 
        name: 'mixtral', 
        label: 'Mixtral 8x7B', 
        dimensions: 32768,
        type: 'llm',
      },
      { 
        name: 'phi4', 
        label: 'Phi 4', 
        dimensions: 32000,
        type: 'llm',
      },
      {
        name:'gamma2:2B',
        label:'Gamma 2 2B',
        dimensions:32000,
        type:'llm',
      },
      {
        name:'gamma2:9b',
        label:'Gamma 2 9B',
        dimensions:32000,
        type:'llm',
      },
      {
        name:'llava:7b',
        label:'Llava 7B',
        dimensions:32000,
        type:'llm',
      },
      {
        name:'llava:13b',
        label:'Llava 13B',
        dimensions:32000,
        type:'llm',
      },
      
      { 
        name: 'nomic-embed-text', 
        label: 'Nomic Embed', 
        dimensions: 768,
        maxInputLength: 8192,
        type: 'embedding',
      },
    ],
  },
  [LLMProviderEnum.GOOGLE]: {
    baseUrl: 'https://generativelanguage.googleapis.com/v1',
    isEnabled: true,
    models: [
      { 
        name: 'gemini-pro', 
        label: 'Gemini Pro', 
        dimensions: 32000,
        type: 'llm',
        pricing: { input: 0.00025, output: 0.0005 }
      },
      { 
        name: 'gemini-ultra', 
        label: 'Gemini Ultra', 
        dimensions: 32000,
        type: 'llm',
        pricing: { input: 0.0008, output: 0.0012 }
      },
    ],
  },
  [LLMProviderEnum.MISTRAL]: {
    baseUrl: 'https://api.mistral.ai/v1',
    isEnabled:false,
    models: [
      { 
        name: 'mistral-large', 
        label: 'Mistral Large', 
        dimensions: 32000,
        type: 'llm',
        pricing: { input: 0.008, output: 0.024 }
      },
      { 
        name: 'mistral-medium', 
        label: 'Mistral Medium', 
        dimensions: 32000,
        type: 'llm',
        pricing: { input: 0.002, output: 0.006 }
      },
      { 
        name: 'mistral-small', 
        label: 'Mistral Small', 
        dimensions: 32000,
        type: 'llm',
        pricing: { input: 0.0002, output: 0.0006 }
      },
    ],
  },
  [LLMProviderEnum.BAIDU]: {
    baseUrl: 'https://aip.baidubce.com/rpc/2.0/ai_custom/v1/wenxinworkshop',
    isEnabled: false,
    models: [
      { 
        name: 'ernie-4.0', 
        label: 'ERNIE 4.0', 
        dimensions: 16000,
        type: 'llm',
      },
      { 
        name: 'ernie-3.5', 
        label: 'ERNIE 3.5', 
        dimensions: 12000,
        type: 'llm',
      },
      { 
        name: 'embedding-v1', 
        label: 'Embedding V1', 
        dimensions: 384,
        maxInputLength: 3000,
        type: 'embedding',
      },
    ],
  },
  [LLMProviderEnum.ALIBABA]: {  
    baseUrl: process.env.ALIBABA_API_BASE_URL || 'https://dashscope.aliyuncs.com/api/v1',
    isEnabled:true,
    models: [
      { 
        name: 'qwen-max', 
        label: 'Qwen Max', 
        dimensions: 32000,
        type: 'llm',
      },
      { 
        name: 'qwen-plus', 
        label: 'Qwen Plus', 
        dimensions: 16000,
        type: 'llm',
      },
      { 
        name: 'embedding-v2', 
        label: 'Embedding V2', 
        dimensions: 1024,
        maxInputLength: 2048,
        type: 'embedding',
      },
    ],
  },
  [LLMProviderEnum.MOONSHOT]: {
    baseUrl: 'https://api.moonshot.cn/v1',
    isEnabled: false,
    models: [
      { 
        name: 'kimi-v1', 
        label: 'Kimi V1', 
        dimensions: 32000,
        type: 'llm',
      },
    ],
  },
  [LLMProviderEnum.DEEPSEEK]: {
    baseUrl: 'https://api.deepseek.com/v1',
    isEnabled: true,
    models: [
      { 
        name: 'deepseek-chat', 
        label: 'DeepSeek Chat', 
        dimensions: 32000,
        type: 'llm',
      },
    ],
  },
  [LLMProviderEnum.BAICHUAN]: {
    baseUrl: 'https://api.baichuan-ai.com/v1',
    isEnabled: false,
    models: [
      { 
        name: 'baichuan-53b', 
        label: 'Baichuan 53B', 
        dimensions: 16000,
        type: 'llm',
      },
    ],
  },
  [LLMProviderEnum.AZURE]: {
    baseUrl: process.env.AZURE_API_BASE || '',
    isEnabled: false,
    models: [],
  },
};

// Helper functions
export const getProviderBaseUrl = (provider: LLMProvider): string => {
  return modelConfig[provider].baseUrl;
};

export const getProviderModels = (provider: LLMProvider, type?: ModelType): LLMModel[] => {
  const providerConfig = modelConfig[provider];
  if (!providerConfig) return [];
  
  return type 
    ? providerConfig.models.filter(model => model.type === type)
    : providerConfig.models;
};

export const getModelByName = (provider: LLMProvider, modelName: string): LLMModel | undefined => {
  const providerConfig = modelConfig[provider];
  if (!providerConfig) return undefined;
  
  return providerConfig.models.find(model => model.name === modelName);
};

export const getEmbeddingModels = (provider: LLMProvider): LLMModel[] => {
  return getProviderModels(provider, 'embedding');
};

export const getLLMModels = (provider: LLMProvider): LLMModel[] => {
  return getProviderModels(provider, 'llm');
};

// Default parameters for different model types
export const defaultParameters = {
  chat: {
    temperature: 0.7,
    topP: 0.95,
    maxTokens: 2048,
  },
  completion: {
    temperature: 0.2,
    topP: 0.9,
    maxTokens: 2048,
  },
};

