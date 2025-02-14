'use server';

import { prisma } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import { lightragClient } from '@/lib/rpc-client';
import { saveFile, deleteFile } from '@/lib/file-storage';
import fs from 'fs';
import path from 'path';
import type { Document, Prisma } from '.prisma/client';
import { extractTextFromFile } from '@/lib/document-parser';
import { ActionResponse, createSuccessResponse, createErrorResponse } from '@/lib/error-handler';
import { StorageConfig, FileType } from '@/config/storage';
import { computeMdHashId } from '@/lib/utils';
import { DocProcessingStatus } from '@/types/doc';

export interface DocumentForm {
  title: string;
  content?: string | null;
  summary?: string | null;
  tags?: string | null;
  fileType?: string | null;
  filePath?: string | null;
  fileName?: string | null;
  fileSize?: number | null;
}

interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
}

// 添加一个辅助函数来生成摘要
function generateSummary(content: string | null): string | null {
  if (!content) return null;
  return content.slice(0, 100).trim();
}



export async function getDocument(id: string): Promise<ActionResponse<Document>> {
 
  try {
    const document = await prisma.document.findUnique({
      where: {
        id: parseInt(id),
        isDeleted: false
      }
    });

    if (!document) {
      return createErrorResponse('文档不存在');
    }

    let embeddingStatus = {
      status: document.processingStatus as DocProcessingStatus,
      contentSummary: document.contentSummary,
      contentLength: document.contentLength ?? 0,
      createdAt: document.embeddingCreatedAt,
      updatedAt: document.embeddingUpdatedAt,
      chunksCount: document.chunksCount ?? 0,
      error: document.processingError,
      metadata: document.processingMeta ? JSON.parse(document.processingMeta) : {}
    };

    console.log('getDocument',  document)
    // Only fetch status from lightrag if document is not in final state
    if (document.processingStatus !== DocProcessingStatus.PROCESSED &&
      document.processingStatus !== DocProcessingStatus.FAILED) {
      try {
        const status = await lightragClient.getDocStatus(document.hashId);

        if (status) {
          console.log('status', status)
          // Extract the actual status value from the Python enum format
          const lightragStatus = typeof status.status === 'string'
            ? status.status
            : (status.status as any)?.toString()?.split("'")[1] ?? status.status;

          // Map lightrag status to our status
          const statusMap: Record<string, DocProcessingStatus> = {
            'pending': DocProcessingStatus.PENDING,
            'processing': DocProcessingStatus.PROCESSING,
            'processed': DocProcessingStatus.PROCESSED,
            'failed': DocProcessingStatus.FAILED,
            'none': DocProcessingStatus.NONE
          };

          const processedStatus = statusMap[lightragStatus.toLowerCase()] || DocProcessingStatus.NONE;

          // Update document in database
          const updateData: Prisma.DocumentUpdateInput = {
            processingStatus: processedStatus,
            contentSummary: status.content_summary,
            contentLength: status.content_length,
            chunksCount: status.chunks_count,
            processingError: status.error,
            processingMeta: status.metadata ? JSON.stringify(status.metadata) : null,
            embeddingUpdatedAt: new Date()
          };

          await prisma.document.update({
            where: { id: parseInt(id) },
            data: updateData
          });

          // Update embedding status with new data
          embeddingStatus = {
            status: processedStatus,
            contentSummary: status.content_summary,
            contentLength: status.content_length ?? 0,
            createdAt: document.embeddingCreatedAt,
            updatedAt: new Date(),
            chunksCount: status.chunks_count ?? 0,
            error: status.error,
            metadata: status.metadata ?? {}
          };
        }
      } catch (error) {
        console.error('Failed to fetch embedding status:', error);
      }
    }

    return createSuccessResponse({
      ...document,
      embeddingStatus
    });
  } catch (error) {
    return createErrorResponse(error instanceof Error ? error : new Error('获取文档失败'));
  }
}

export async function getDocuments(page = 1, pageSize = 10): Promise<ActionResponse<PaginatedResult<Document>>> {
  try {
    const skip = (page - 1) * pageSize;
    const [documents, total] = await Promise.all([
      prisma.document.findMany({
        where: {
          isDeleted: false
        },
        orderBy: { updatedAt: 'desc' },
        skip,
        take: pageSize,
      }),
      prisma.document.count({
        where: {
          isDeleted: false
        }
      })
    ]);

    return createSuccessResponse({
      data: documents,
      total,
      page,
      pageSize
    });
  } catch (error) {
    return createErrorResponse(error instanceof Error ? error : new Error('获取文档列表失败'));
  }
}

export async function setRagType(type: 'naive' | 'graph'): Promise<ActionResponse<void>> {
  try {
    lightragClient.setRagType(type);
    return createSuccessResponse(undefined);
  } catch (error) {
    return createErrorResponse(error instanceof Error ? error : new Error('切换RAG类型失败'));
  }
}

export async function createDocument(document: DocumentForm): Promise<ActionResponse<Document>> {
  try {
    // 如果没有提供摘要但有内容，则生成摘要
    const summary = document.summary ?? generateSummary(document.content ?? null);
    const hashId = computeMdHashId(document.content ?? '', 'doc-');

    const documentData: Prisma.DocumentCreateInput = {
      title: document.title,
      content: document.content ?? null,
      contentSummary: summary,
      tags: document.tags ?? '',
      fileType: document.fileType ?? 'txt',
      isDeleted: false,
      hashId: hashId,
      processingStatus: DocProcessingStatus.PENDING,
      contentLength: document.content?.length ?? 0,
      embeddingCreatedAt: new Date(),
      embeddingUpdatedAt: new Date()
    };

    const newDocument = await prisma.document.create({
      data: documentData
    });

    if (newDocument?.content&&newDocument?.content?.length > 0) {

      // Send document to Python backend via RPC in background
      Promise.resolve().then(async () => {
        try {
          await lightragClient.addDocument(document.content ?? '', {
            id: newDocument.id,
            hashId: hashId,
            title: document.title,
            tags: document.tags ?? '',
            fileType: document.fileType ?? ''
          });
        } catch (error) {
          console.error('Failed to send document to RAG backend:', error);
          // Update document status to FAILED if sending to RAG backend fails
          await prisma.document.update({
            where: { id: newDocument.id },
            data: {
              processingStatus: DocProcessingStatus.FAILED,
              processingError: error instanceof Error ? error.message : '发送到RAG后端失败',
              embeddingUpdatedAt: new Date()
            }
          });
        }
      });
    }


    revalidatePath('/documents');
    return createSuccessResponse(newDocument);
  } catch (error) {
    return createErrorResponse(error instanceof Error ? error : new Error('创建文档失败'));
  }
}

export async function updateDocument(id: string, document: DocumentForm): Promise<ActionResponse<Document>> {
  try {
    // 如果没有提供摘要但有内容，则生成摘要
    const summary = document.summary ?? generateSummary(document.content ?? null);
    const hashId = computeMdHashId(document.content ?? '', 'doc-');

    const documentData: Prisma.DocumentUpdateInput = {
      title: document.title,
      content: document.content ?? '',
      contentSummary: generateSummary(document.content ?? null),
      tags: document.tags ?? '',
      hashId: hashId,
      processingStatus: DocProcessingStatus.PENDING,
      contentLength: document.content?.length ?? 0,
      embeddingUpdatedAt: new Date()
    };

    const updatedDocument = await prisma.document.update({
      where: {
        id: parseInt(id),
        isDeleted: false
      },
      data: documentData
    });

    // Send document to Python backend via RPC in background
    Promise.resolve().then(async () => {
      try {
        await lightragClient.updateDocument(document.content ?? '', {
          id: updatedDocument.id,
          hashId: hashId,
          title: document.title,
          tags: document.tags ?? '',
          fileType: updatedDocument.fileType ?? ''
        });
      } catch (error) {
        console.error('Failed to send document to RAG backend:', error);
        // Update document status to FAILED if sending to RAG backend fails
        await prisma.document.update({
          where: { id: updatedDocument.id },
          data: {
            processingStatus: DocProcessingStatus.FAILED,
            processingError: error instanceof Error ? error.message : '发送到RAG后端失败',
            embeddingUpdatedAt: new Date()
          }
        });
      }
    });

    revalidatePath('/documents');
    revalidatePath(`/documents/${id}`);
    return createSuccessResponse(updatedDocument);
  } catch (error) {
    return createErrorResponse(error instanceof Error ? error : new Error('更新文档失败'));
  }
}

export async function deleteDocument(id: string): Promise<ActionResponse<Document>> {
  try {
    const document = await prisma.document.findUnique({
      where: { id: parseInt(id) }
    });


    console.log('document', document)
    if (document?.filePath) {
      deleteFile(document.filePath);
    }

    const response = await prisma.document.update({
      where: { id: parseInt(id) },
      data: { isDeleted: true }
    });

    const hashId = document?.hashId;
    // Send document to Python backend via RPC in background
    Promise.resolve().then(async () => {
      try {
        await lightragClient.deleteDocument(hashId);
      } catch (error) {
        console.error('Failed to send document to RAG backend:', error);
      }
    });

    revalidatePath('/documents');
    return createSuccessResponse(response);
  } catch (error) {
    return createErrorResponse(error instanceof Error ? error : new Error('删除文档失败'));
  }
}

export async function deleteEmbedding(id: string): Promise<ActionResponse<void>> {
  try {
    const document = await prisma.document.findUnique({
      where: { id: parseInt(id) },
      select: { hashId: true }
    });

    if (!document?.hashId) {
      return createErrorResponse(new Error('文档不存在或没有嵌入'));
    }

    await lightragClient.deleteDocument(document.hashId);

    // 更新文档状态
    await prisma.document.update({
      where: { id: parseInt(id) },
      data: {
        processingStatus: DocProcessingStatus.NONE,
        contentSummary: null,
        contentLength: null,
        chunksCount: null,
        processingError: null,
        processingMeta: null,
        embeddingUpdatedAt: new Date()
      }
    });

    revalidatePath('/documents');
    return createSuccessResponse(undefined);
  } catch (error) {
    return createErrorResponse(error instanceof Error ? error : new Error('删除文档嵌入失败'));
  }
}

async function extractTextContent(file: File, fileType: string): Promise<string> {
  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const content = await extractTextFromFile(buffer, fileType);

    if (!content) {
      console.warn('No text content extracted, falling back to raw text');
      return await file.text();
    }

    return content;
  } catch (error) {
    console.error('Failed to extract text content:', error);
    return await file.text(); // Fallback to raw text
  }
}

export async function uploadDocument(formData: FormData): Promise<ActionResponse<Document>> {
  const file = formData.get('file') as File;
  if (!file) {
    return createErrorResponse('请选择文件');
  }

  // Get file extension
  const fileType = file.name.split('.').pop()?.toLowerCase() || '';

  // Validate file type
  if (!StorageConfig.SUPPORTED_FILE_TYPES.includes(fileType as any)) {
    return createErrorResponse(`不支持的文件类型。支持的类型: ${StorageConfig.SUPPORTED_FILE_TYPES.join(', ')}`);
  }

  // Validate file size
  if (file.size > StorageConfig.MAX_FILE_SIZE) {
    return createErrorResponse('文件大小不能超过5MB');
  }

  try {
    // Save file to local storage
    const storagePath = StorageConfig.UPLOAD_DIR;
    console.log('storagePath', storagePath)
    const { filePath, fileName, fileSize } = await saveFile(file, storagePath);

    // Extract text content from the file
    const textContent = await extractTextContent(file, fileType);
    if (!textContent) {
      return createErrorResponse('无法提取文件内容');
    }

    // Generate summary and hashId
    const summary = textContent.slice(0, 200).trim();
    const hashId = computeMdHashId(textContent, 'doc-');

    const documentData: Prisma.DocumentCreateInput = {
      title: fileName,
      content: textContent,
      contentSummary: generateSummary(textContent),
      filePath,
      fileName,
      fileSize,
      fileType,
      tags: '',
      isDeleted: false,
      hashId: hashId,
      processingStatus: DocProcessingStatus.PENDING,
      contentLength: textContent.length,
      embeddingCreatedAt: new Date(),
      embeddingUpdatedAt: new Date()
    };

    const newDocument = await prisma.document.create({
      data: documentData
    });

    // Send document to Python backend via RPC in background
    Promise.resolve().then(async () => {
      try {
        await lightragClient.addDocument(textContent, {
          id: newDocument.id,
          hashId: hashId,
          title: fileName,
          tags: '',
          fileType
        });
      } catch (error) {
        console.error('Failed to send document to RAG backend:', error);
      }
    });

    revalidatePath('/documents');
    return createSuccessResponse(newDocument);
  } catch (error) {
    console.error('Upload error:', error instanceof Error ? error.message : String(error));
    return createErrorResponse(error instanceof Error ? error : new Error('上传文件失败'));
  }
}

export async function downloadDocument(id: string): Promise<ActionResponse<{
  content: string;
  fileName: string;
  fileType: string;
}>> {
  try {
    const document = await prisma.document.findUnique({
      where: {
        id: parseInt(id),
        isDeleted: false
      }
    });

    if (!document) {
      return createErrorResponse('文档不存在');
    }

    if (!document.filePath) {
      // For text documents without files, return the content directly
      return createSuccessResponse({
        content: document.content || '',
        fileName: `${document.title}.txt`,
        fileType: 'text'
      });
    }

    let fullPath;
    if (path.isAbsolute(document.filePath)) {
      fullPath = document.filePath;
    } else if (document.filePath.startsWith('Users/')) {
      fullPath = '/' + document.filePath;
    } else {
      fullPath = path.join(process.cwd(), document.filePath);
    }

    if (!fs.existsSync(fullPath)) {
      return createErrorResponse('文件不存在');
    }

    // Read file as binary data
    const fileContent = fs.readFileSync(fullPath);

    // Convert binary data to base64
    const base64Content = Buffer.from(fileContent).toString('base64');

    // Remove any existing data URL prefix
    const cleanBase64 = base64Content.replace(/^data:.+;base64,/, '');

    return createSuccessResponse({
      content: cleanBase64,
      fileName: document.fileName || document.title,
      fileType: document.fileType || 'unknown'
    });
  } catch (error) {
    console.error('Download error:', error);
    return createErrorResponse(error instanceof Error ? error : new Error('下载文件失败'));
  }
}

export async function reembedDocument(id: string): Promise<ActionResponse<Document>> {
  try {
    const document = await prisma.document.findUnique({
      where: {
        id: parseInt(id),
        isDeleted: false
      }
    });

    if (!document) {
      return createErrorResponse('文档不存在');
    }

    let textContent = document.content;
    const hashId = document.hashId;


    // If it's a file-based document, re-extract the text content
    if (document.filePath && document.fileType) {
      let fullPath;
      if (path.isAbsolute(document.filePath)) {
        fullPath = document.filePath;
      } else if (document.filePath.startsWith('Users/')) {
        fullPath = '/' + document.filePath;
      } else {
        fullPath = path.join(process.cwd(), document.filePath);
      }

      if (!fs.existsSync(fullPath)) {
        return createErrorResponse('文件不存在');
      }

      // Read file content
      const fileBuffer = fs.readFileSync(fullPath);
      try {
        textContent = await extractTextFromFile(fileBuffer, document.fileType);
        if (!textContent) {
          return createErrorResponse('无法提取文件内容');
        }
      } catch (error) {
        console.error('Failed to extract text from file:', error);
        return createErrorResponse('提取文件内容失败');
      }
    }

    if (!textContent) {
      return createErrorResponse('文档内容为空');
    }

    // Update document status to PENDING before starting reembedding
    await prisma.document.update({
      where: { id: parseInt(id) },
      data: {
        processingStatus: DocProcessingStatus.PENDING,
        processingError: null,
        processingMeta: null,
        embeddingUpdatedAt: new Date()
      }
    });

    // Start reembedding process in background
    Promise.resolve().then(async () => {
      try {
        await lightragClient.reembedDocument(textContent, {
          id: document.id,
          hashId: hashId,
          title: document.title,
          tags: document.tags ?? '',
          fileType: document.fileType ?? ''
        });
        console.log('Document reembedding completed for id:', id);
      } catch (error) {
        console.error('Failed to re-embed document:', error);

      }
    });

    // Return immediately to not block the UI
    return createSuccessResponse(document);
  } catch (error) {
    return createErrorResponse(error instanceof Error ? error : new Error('重新嵌入文档失败'));
  }
} 