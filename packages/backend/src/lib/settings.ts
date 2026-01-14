import { Settings } from '@/types/settings';

export const defaultSettings: Settings = {
    id: '1',
    initialized: false,
    vectorDb: 'chroma',
    embeddingModelId: undefined,
    llmModelId: undefined,
    chunkSize: 1000,
    overlap: 200,
    radius: 0.6,
    ragType: 'naiverag',
    speechModelId: undefined,
    transcriptionModelId: undefined,
    createdAt: new Date(),
    updatedAt: new Date()
  };
