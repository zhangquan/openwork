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
  reasoning?: boolean;
  functionCalling?: boolean;
  responseStructure?: boolean;
  multimodal?: boolean;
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
  isLocal?: boolean;
}

// Consolidated model configuration
export const modelConfig: Record<LLMProviderEnum, ProviderModelConfig> = {
  [LLMProviderEnum.OPENAI]: {
    baseUrl: process.env.OPENAI_API_BASE_URL || 'https://api.openai.com/v1',
    isEnabled: false,
    models: [
      {
        name: 'gpt-4o',
        label: 'GPT-4o',
        dimensions: 128000,
        type: 'llm',
        pricing: { input: 0.01, output: 0.03 },
        multimodal: true
      },
      {
        name: 'gpt-4o-mini',
        label: 'GPT-4o Mini',
        dimensions: 8192,
        type: 'llm',
        pricing: { input: 0.03, output: 0.06 },
        multimodal: true
      },
      {
        name: 'gpt-4',
        label: 'GPT-4',
        dimensions: 16385,
        type: 'llm',
        pricing: { input: 0.0015, output: 0.002 }
      },
      {
        name: 'gpt-o3-mini',
        label: 'GPT-o3 Mini',
        dimensions: 16385,
        type: 'llm',
        pricing: { input: 0.0015, output: 0.002 },
        reasoning: true,
      },
      {
        name: 'gpt-o3-mini-high',
        label: 'GPT-o3 Mini High ',
        dimensions: 16385,
        type: 'llm',
        pricing: { input: 0.0015, output: 0.002 },
        reasoning: true,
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
    isEnabled: false,
    models: [
      {
        name: 'claude-3.5-sonnet',
        label: 'Claude 3.5 Sonnet',
        dimensions: 200000,
        type: 'llm',
        pricing: { input: 0.015, output: 0.075 }
      },
      {
        name: 'claude-3.5-opus',
        label: 'Claude 3.5 Opus',
        dimensions: 200000,
        type: 'llm',
        pricing: { input: 0.003, output: 0.015 }
      },
      {
        name: 'claude-3.5-haiku',
        label: 'Claude 3.5 Haiku',
        dimensions: 200000,
        type: 'llm',
        pricing: { input: 0.0015, output: 0.0075 }
      }
    ],
  },
  [LLMProviderEnum.OLLAMA]: {
    baseUrl: process.env.OLLAMA_HOST || 'http://localhost:11434',
    isEnabled: true,
    isLocal: true,
    models: [
      //deepseek
      {
        name: 'deepseek-r1:7b',
        label: 'DeepSeek R1 7B',
        dimensions: 32000,
        type: 'llm',
        functionCalling: false,
        responseStructure: false,
        reasoning: true,
      },

      {
        name: 'qwen2.5:3b',
        label: 'Qwen2.5 3B',
        dimensions: 32000,
        type: 'llm',
        functionCalling: true,
        responseStructure: true,
        reasoning: false,
      },
      {
        name: 'qwen2.5:7b',
        label: 'Qwen2.5 7B',
        dimensions: 32000,
        type: 'llm',
        functionCalling: true,
        responseStructure: true,
        reasoning: false,
      },
     
      {
        name: 'llama3.2:3b',
        label: 'Llama 3.2 3B',
        dimensions: 4096,
        type: 'llm',
        functionCalling: true,
        responseStructure: true,
        reasoning: false,
      },

      {
        name: 'llama3.3:70b',
        label: 'Llama 3.3 70B',
        dimensions: 4096,
        type: 'llm',
        functionCalling: true,
        responseStructure: true,
        reasoning: false,
      },

     
      {
        name: 'llava:7b',
        label: 'Llava 7B',
        dimensions: 32000,
        type: 'llm',
        functionCalling: false,
        responseStructure: false,
        reasoning: false,
        multimodal: true,
      },
      {
        name: 'llava:13b',
        label: 'Llava 13B',
        dimensions: 32000,
        type: 'llm',
        functionCalling: false,
        responseStructure: false,
        reasoning: false,
        multimodal: true,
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
    isEnabled: false,
    models: [
      {
        name: 'gemini-1.5-pro',
        label: 'Gemini 1.5 Pro',
        dimensions: 32000,
        type: 'llm',
        pricing: { input: 0.00025, output: 0.0005 }
      },
      {
        name: 'gemini-1.5-flash',
        label: 'Gemini 1.5 Flash',
        dimensions: 32000,
        type: 'llm',
        pricing: { input: 0.00025, output: 0.0005 }
      },
      {
        name: 'gemini-1.5-pro-002',
        label: 'Gemini 1.5 Pro 002',
        dimensions: 32000,
        type: 'llm',
        pricing: { input: 0.00025, output: 0.0005 }
      },
    ],
  },
  [LLMProviderEnum.MISTRAL]: {
    baseUrl: 'https://api.mistral.ai/v1',
    isEnabled: false,
    models: [
      {
        name: 'mistral-large',
        label: 'Mistral Large',
        dimensions: 32000,
        type: 'llm',
        pricing: { input: 0.008, output: 0.024 },
        multimodal: false
      },
      {
        name: 'mistral-medium',
        label: 'Mistral Medium',
        dimensions: 32000,
        type: 'llm',
        pricing: { input: 0.002, output: 0.006 },
        multimodal: false
      },
      {
        name: 'mistral-small',
        label: 'Mistral Small',
        dimensions: 32000,
        type: 'llm',
        pricing: { input: 0.0002, output: 0.0006 },
        multimodal: false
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
        multimodal: true
      },
      {
        name: 'ernie-3.5',
        label: 'ERNIE 3.5',
        dimensions: 12000,
        type: 'llm',
        multimodal: false
      },
      {
        name: 'embedding-v1',
        label: 'Embedding V1',
        dimensions: 384,
        maxInputLength: 3000,
        type: 'embedding',
        multimodal: false
      },
    ],
  },
  [LLMProviderEnum.ALIBABA]: {
    baseUrl: process.env.ALIBABA_API_BASE_URL || 'https://dashscope.aliyuncs.com/api/v1',
    isEnabled: false,
    models: [
      {
        name: 'qwen-max',
        label: 'Qwen Max',
        dimensions: 32000,
        type: 'llm',
        multimodal: true
      },
      {
        name: 'qwen-plus',
        label: 'Qwen Plus',
        dimensions: 16000,
        type: 'llm',
        multimodal: true
      },
     
      {
        name: 'multimodal-embedding-v1',
        label: 'multimodal-embedding-v1',
        dimensions: 1024,
        maxInputLength: 512,
        type: 'embedding',
        multimodal: true
      },
      {
        name: 'text-embedding-v3',
        label: 'text-embedding-v3',
        dimensions: 1024,
        maxInputLength: 512,
        type: 'embedding',

      },
      {
        name: 'text-embedding-v2',
        label: 'text-embedding-v2',
        dimensions: 1536 ,
        maxInputLength: 512,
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
        multimodal: false
      },
    ],
  },
  [LLMProviderEnum.DEEPSEEK]: {
    baseUrl: 'https://api.deepseek.com/v1',
    isEnabled: false,
    models: [
      {
        name: 'deepseek-chat',
        label: 'DeepSeek Chat',
        dimensions: 32000,
        type: 'llm',
        multimodal: false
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
        multimodal: false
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

