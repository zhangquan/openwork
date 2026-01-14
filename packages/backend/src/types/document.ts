import { BaseModel, ID } from './common';

export enum DocProcessingStatus {
  NONE = 'NONE',
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  PROCESSED = 'PROCESSED',
  FAILED = 'FAILED'
}

export interface IDocument extends BaseModel {
  title: string;
  content?: string;
  summary?: string;
  filePath?: string;
  fileName?: string;
  fileSize?: number;
  fileType?: string;
  isDeleted: boolean;
  tags?: string;
  hashId: string;
  
  // Embedding configuration and processing status
  embedderConfig?: {
    processingStatus?: DocProcessingStatus;
    contentSummary?: string;
    contentLength?: number;
    chunksCount?: number;
    processingError?: string;
    processingMeta?: string;
    embeddingCreatedAt?: Date;
    embeddingUpdatedAt?: Date;
    embedderId?: string;
  };

  // Folder relations
  isFolder: boolean;
  parentId?: ID;
  parent?: IDocument;
  children?: IDocument[];
}

export interface IDocumentPath {
  id: ID;
  title: string;
}

export interface IDocumentMetadata {
  id: ID;
  hashId: string;
  title: string;
  tags?: string;
  fileType?: string;
} 