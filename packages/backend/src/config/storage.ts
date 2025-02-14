import path from 'path';

export const StorageConfig = {
  // 文件上传根目录
  UPLOAD_DIR: path.join(process.cwd(), 'storage', 'file'),
  
  // 文件大小限制 (5MB)
  MAX_FILE_SIZE: 5 * 1024 * 1024,
  
  // 支持的文件类型
  SUPPORTED_FILE_TYPES: ['pdf', 'docx', 'txt', 'md', 'doc'] as const,
  
  // 文件类型映射
  FILE_TYPE_MAP: {
    '.txt': 'txt',
    '.md': 'md',
    '.json': 'json',
    '.csv': 'csv',
    '.xml': 'xml',
    '.html': 'html',
    '.htm': 'html',
    '.doc': 'doc',
    '.docx': 'docx',
    '.pdf': 'pdf'
  } as const,
  
  // 文件类型对应的 MIME 类型
  MIME_TYPE_MAP: {
    'txt': 'text/plain',
    'md': 'text/markdown',
    'json': 'application/json',
    'csv': 'text/csv',
    'xml': 'application/xml',
    'html': 'text/html',
    'htm': 'text/html',
    'doc': 'application/msword',
    'docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'pdf': 'application/pdf'
  } as const
} as const;

// 类型定义
export type FileType = typeof StorageConfig.FILE_TYPE_MAP[keyof typeof StorageConfig.FILE_TYPE_MAP];
export type SupportedFileType = typeof StorageConfig.SUPPORTED_FILE_TYPES[number];
export type MimeType = typeof StorageConfig.MIME_TYPE_MAP[keyof typeof StorageConfig.MIME_TYPE_MAP]; 