import fs from 'fs';
import path from 'path';
import { randomUUID } from 'crypto';
import { FileType, StorageConfig } from '../config/storage';

export interface SaveFileResult {
  filePath: string;
  fileName: string;
  fileSize: number;
  fileType: FileType | 'unknown';
}

export async function saveFile(file: File, storagePath: string): Promise<SaveFileResult> {
  const fileExtension = path.extname(file.name).toLowerCase();
  const fileName = file.name;
  const uniqueFileName = `${randomUUID()}${fileExtension}`;
  
  // Ensure storage directory exists using an absolute path
  
  if (!fs.existsSync(storagePath)) {
    fs.mkdirSync(storagePath, { recursive: true });
  }
  
  const fullAbsolutePath = path.join(storagePath, uniqueFileName);
  const buffer = await file.arrayBuffer();
  fs.writeFileSync(fullAbsolutePath, Buffer.from(buffer));

  return {
    filePath: uniqueFileName,
    fileName,
    fileSize: file.size,
    fileType: StorageConfig.FILE_TYPE_MAP[fileExtension as keyof typeof StorageConfig.FILE_TYPE_MAP] || 'unknown'
  };
}

export function deleteFile(filePath: string): void {
  const fullPath =  path.join(StorageConfig.UPLOAD_DIR, filePath);
  if (fs.existsSync(fullPath)) {
    fs.unlinkSync(fullPath);
  }
} 