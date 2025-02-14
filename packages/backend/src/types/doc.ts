// 定义文档处理状态常量
export const DocProcessingStatus = {
    PENDING: 'PENDING',
    PROCESSING: 'PROCESSING',
    PROCESSED: 'PROCESSED',
    FAILED: 'FAILED',
    NONE: 'NONE'
} as const;

export type DocProcessingStatus = (typeof DocProcessingStatus)[keyof typeof DocProcessingStatus];

