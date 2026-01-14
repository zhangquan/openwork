import { BaseModel, ID } from './common';
import { User } from './user';

export interface User {
  id: number;
  username: string;
  displayName?: string;
  email?: string;
  avatar?: string;
  theme: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface Settings extends BaseModel {
  initialized: boolean;
  userId?: ID;
  user?: User;
  vectorDb: string;
  embeddingModelId?: string;
  llmModelId?: string;
  chunkSize: number;
  overlap: number;
  radius: number;
  ragType: string;
  speechModelId?: string;
  transcriptionModelId?: string;
}

export interface InitializationData {
  profile?: ProfileStepData;
  provider?: ProviderStepData;
  rag?: RagStepData;
  preferences?: PreferencesStepData;
}

export interface ProfileStepData {
  username: string;
}

export interface ProviderStepData {
  aiProvider: string;
  defaultModel: string;
}

export interface RagStepData {
  embeddingModelId: string;
  chunkSize: number;
  overlap: number;
  radius: number;
}

export interface PreferencesStepData {
  theme: 'light' | 'dark';
}

export interface ProviderSetting extends BaseModel {
  provider: string;
  isDefault: boolean;
  apiEndpoint?: string;
  apiKey?: string;
  isEnabled: boolean;
  isLocal: boolean;
  isInstalled?: boolean;
  models?: ProviderModel[];
}

export interface ProviderModel extends BaseModel {
  name: string;
  displayName?: string;
  description?: string;
  type: 'llm' | 'embedding';
  modelArgs?: {
    contextLength?: number;
    multimodal?: boolean;
    functionCalling?: boolean;
    responseStructure?: boolean;
    reasoning?: boolean;
    maxInputLength?: number;
  };
  pricing?: Record<string, any>;
  isInstalled?: boolean;
  isDefault?: boolean;
  providerId: ID;
  providerSetting?: ProviderSetting;
} 