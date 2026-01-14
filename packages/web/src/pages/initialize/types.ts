import { LLMProviderEnum } from '@/config/llm-config';

export interface ProfileStepData {
  username: string;
  displayName: string;
  theme: 'light' | 'dark';
}

export interface ProviderStepData {
  aiProvider: LLMProviderEnum;
  defaultModel: string;
}

export interface RagStepData {
  embeddingProvider: string;
  embeddingModel: string;
  embeddingProviderId: number;
  embeddingModelId: number;
  chunkSize: number;
  overlap: number;
  radius: number;
}

export interface PreferencesStepData {
  theme: 'light' | 'dark';
}

export interface InitializationSteps {
  profile: boolean;
  provider: boolean;
  rag: boolean;
  preferences: boolean;
}

export interface InitializationData {
  profile?: ProfileStepData;
  provider?: ProviderStepData;
  rag?: RagStepData;
  preferences?: PreferencesStepData;
} 