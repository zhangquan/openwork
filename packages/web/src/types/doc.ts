// 定义文档处理状态常量
export const DocProcessingStatus = {
    PENDING: 'PENDING',
    PROCESSING: 'PROCESSING',
    PROCESSED: 'PROCESSED',
    FAILED: 'FAILED',
    NONE: 'NONE'
} as const;

export type DocProcessingStatus = (typeof DocProcessingStatus)[keyof typeof DocProcessingStatus];

// 定义嵌入配置接口
export interface EmbedderConfig {
    processingStatus?: DocProcessingStatus;
    contentSummary?: string;
    contentLength?: number;
    chunksCount?: number;
    processingError?: string;
    processingMeta?: string;
    embeddingCreatedAt?: Date;
    embeddingUpdatedAt?: Date;
    embedderId?: string;
}

