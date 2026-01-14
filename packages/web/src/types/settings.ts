import { BaseModel, ID } from './common';
import { User } from './user';

export interface Settings {
  id?: number;
  userId?: number;
  initialized: boolean;
  embeddingModelId?: string;
  chunkSize?: number;
  overlap?: number;
  radius?: number;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface InitializationData {
  username: string;
  displayName?: string;
  theme?: 'light' | 'dark';
}

export interface PreferencesStepData {
  theme: 'light' | 'dark';
}

export interface ProviderSetting {
  id?: number;
  provider: string;
  apiKey?: string;
  baseUrl?: string;
  models?: ProviderModel[];
  createdAt?: Date;
  updatedAt?: Date;
}

export interface ProviderModel {
  id?: number;
  providerId: number;
  name: string;
  displayName?: string;
  contextLength?: number;
  type: ModelType;
  createdAt?: Date;
  updatedAt?: Date;
}

export enum ModelType {
  LLM = 'LLM',
  EMBEDDING = 'EMBEDDING',
  SPEECH = 'SPEECH',
  TRANSCRIPTION = 'TRANSCRIPTION'
} 