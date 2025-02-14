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

export interface Settings {
  id: number;
  initialized: boolean;
  userId?: number;
  user?: User;
  vectorDb: string;
  embeddingModelId?: number;
  embeddingProviderId?: number;
  chunkSize: number;
  overlap: number;
  radius: number;
  ragType: string;
  speechModel: string;
  transcriptionModel: string;
  createdAt: Date;
  updatedAt: Date;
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