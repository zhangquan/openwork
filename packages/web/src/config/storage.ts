import path from 'path';
import storageJson from '../../../shared/config/storage.json';

// Use environment variables for paths
const PROJECT_ROOT = process.env.PROJECT_ROOT!
const UPLOAD_DIR = process.env.UPLOAD_DIR!

export const StorageConfig = {
  ...storageJson,
  PROJECT_ROOT,
  UPLOAD_DIR
} as const;

// 类型定义
export type FileType = typeof StorageConfig.FILE_TYPE_MAP[keyof typeof StorageConfig.FILE_TYPE_MAP];
export type SupportedFileType = typeof StorageConfig.SUPPORTED_FILE_TYPES[number];
export type MimeType = typeof StorageConfig.MIME_TYPE_MAP[keyof typeof StorageConfig.MIME_TYPE_MAP]; 