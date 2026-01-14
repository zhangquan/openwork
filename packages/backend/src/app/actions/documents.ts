'use server';

import { prisma } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import { saveFile, deleteFile } from '@/lib/file-storage';
import fs from 'fs';
import path from 'path';
import type { Document, Prisma } from '.prisma/client';
import { extractTextFromFile } from '@/lib/document-parser';
import { ActionResponse, createSuccessResponse, createErrorResponse, AppError, ErrorCodes } from '@/lib/response-handler';
import { StorageConfig } from '@/config/storage';
import { DocProcessingStatus, EmbedderConfig } from '@/types/doc';
import documentHandler from '@/lib/document-embed';
import { rpc } from '@/lib/rpc';
import { getCurrentUser } from './user';

// Document Form Types
export interface DocumentForm {
  title: string;
  content?: string | null;
  summary?: string | null;
  tags?: string | null;
  fileType?: string | null;
  filePath?: string | null;
  fileName?: string | null;
  fileSize?: number | null;
  parentId?: number | null;
  isFolder?: boolean;
}

interface DocumentWithChildren extends Document {
  _count?: {
    children: number;
  };
  childCount?: number;
}

interface PaginatedDocumentResult {
  data: DocumentWithChildren[];
  total: number;
}

interface DocumentFilter {
  excludeFolders?: boolean;
}

export interface DocumentPathItem {
  id: string;
  title: string;
}

// Helper Functions
function generateSummary(content: string | null): string | null {
  if (!content) return null;
  return content.slice(0, 100).trim();
}

// Document Actions
export async function getDocument(id: string): Promise<ActionResponse<Document>> {
  try {
    const document = await prisma.document.findUnique({
      where: {
        id: id,
        isDeleted: false
      },
    });

    if (!document) {
      return createErrorResponse(new AppError('文档不存在', ErrorCodes.NOT_FOUND));
    }

  
    return createSuccessResponse(document);
  } catch (error) {
    console.error('Get document error:', error);
    return createErrorResponse(error instanceof Error ? error : new Error('获取文档失败'));
  }
}

export async function getDocuments(
  page: number = 1,
  pageSize: number = 10,
  parentId: string | null = null,
  filter?: DocumentFilter
): Promise<ActionResponse<PaginatedDocumentResult>> {
  try {
    const skip = (page - 1) * pageSize;

    const where: Prisma.DocumentWhereInput = {
      isDeleted: false,
      ...(parentId !== undefined && { parentId: parentId })
    };

    if (filter?.excludeFolders) {
      where.fileType = { not: 'folder' };
    }

    console.log(where);
    const [documents, total] = await Promise.all([
      prisma.document.findMany({
        where,
        orderBy: {
          createdAt: 'desc'
        },
        skip,
        take: pageSize
      }),
      prisma.document.count({
        where
      })
    ]);

    return createSuccessResponse({ 
      data: documents, 
      total 
    });
  } catch (error) {
    console.error('Failed to get documents:', error);
    return createErrorResponse(new Error('获取文档列表失败'));
  }
}

export async function createDocument(document: DocumentForm): Promise<ActionResponse<Document>> {
  try {
    const summary = document.summary ?? generateSummary(document.content ?? null);
    const user = await getCurrentUser();
    const userData = user.data;
    const embedder_id = userData?.settings?.embeddingModelId
    const documentData: Prisma.DocumentCreateInput = {
      title: document.title,
      content: document.content ?? null,
      summary: summary,
      tags: document.tags ?? '',
      fileType: document.isFolder ? 'folder' : (document.fileType ?? 'txt'),
      isDeleted: false,
      hashId: "",
      embedderConfig: {
        processingStatus: DocProcessingStatus.PENDING,
        contentSummary: summary,
        contentLength: document.content?.length ?? 0,
        embedderId: embedder_id,
        embeddingCreatedAt: new Date(),
        embeddingUpdatedAt: new Date()
      },
      isFolder: document.isFolder ?? false,
      parent: document.parentId ? { connect: { id: String(document.parentId) } } : undefined
    };

    const newDocument = await prisma.document.create({
      data: documentData
    });

    if (!document.isFolder && document.content && document.content.length > 0) {
      Promise.resolve().then(async () => {
        try {
          const result = await documentHandler.handleDocumentEmbedding(newDocument, document.content ?? '', {
            embedder_id: embedder_id,
          });
          console.log(result);
          if (result) {
            await prisma.document.update({
              where: { id: newDocument.id },
              data: {   
                embedderConfig: {
                  processingStatus: DocProcessingStatus.PROCESSED,
                  processingError: '',
                  processingMeta: '',
                  embeddingUpdatedAt: new Date()
                }
              }
            });
          }
        } catch (error) {
          console.error('Failed to send document to RAG backend:', error);
        }
      });
    }

    revalidatePath('/documents');
    return createSuccessResponse(newDocument);
  } catch (error) {
    console.error('Create document error:', error);
    return createErrorResponse(error instanceof Error ? error : new Error('创建文档失败'));
  }
}

export async function updateDocument(id: string, document: DocumentForm): Promise<ActionResponse<Document>> {
  try {
    const summary = generateSummary(document.content ?? null);
    const documentData: Prisma.DocumentUpdateInput = {
      title: document.title,
      content: document.content ?? '',
      summary: summary,
      tags: document.tags ?? '',
      hashId: '',
      embedderConfig: {
        processingStatus: DocProcessingStatus.PENDING,
        contentSummary: summary,
        contentLength: document.content?.length ?? 0,
        embeddingUpdatedAt: new Date()
      }
    };

    const user = await getCurrentUser();
    const userData = user.data;

    const updatedDocument = await prisma.document.update({
      where: {
        id: id,
        isDeleted: false
      },
      data: documentData
    });

    // Send document to Python backend via RPC in background
    Promise.resolve().then(async () => {
      try {
        const result = await documentHandler.updateDocumentEmbedding(updatedDocument, document.content ?? '', { 
          isUpdate: true,
          embedder_id: userData?.settings?.embeddingModelId,
        });
        console.log(result);
        await prisma.document.update({
          where: { id: updatedDocument.id },
          data: {   
            embedderConfig: {
              processingStatus: DocProcessingStatus.PROCESSED,
              processingError: '',
              processingMeta: '',
              embeddingUpdatedAt: new Date()
            }
          }
        });
      } catch (error) {
        console.error('Failed to send document to RAG backend:', error);
      }
    });

    revalidatePath('/documents');
    revalidatePath(`/documents/${id}`);
    return createSuccessResponse(updatedDocument);
  } catch (error) {
    return createErrorResponse(error instanceof Error ? error : new Error('更新文档失败'));
  }
}


export async function updateDocumentTitle(id: string, title: string): Promise<ActionResponse<Document>> {
  try {
    const documentData: Prisma.DocumentUpdateInput = {
      title: title,
    };

    const updatedDocument = await prisma.document.update({
      where: {
        id: id,
        isDeleted: false
      },
      data: documentData
    });



    revalidatePath('/documents');
    revalidatePath(`/documents/${id}`);
    return createSuccessResponse(updatedDocument);
  } catch (error) {
    return createErrorResponse(error instanceof Error ? error : new Error('更新文档标题失败'));
  }
}

export async function deleteDocument(id: string): Promise<ActionResponse<Document>> {
  try {
    const document = await prisma.document.findUnique({
      where: {  id }
    });

    if (!document) {
      return createErrorResponse(new AppError('文档不存在', ErrorCodes.NOT_FOUND));
    }

    // Delete the file if it exists
    if (document.filePath) {
      deleteFile(document.filePath);
    }

    const response = await prisma.document.update({
      where: { id: id },
      data: { isDeleted: true }
    });

    // Delete document from Python backend via RPC in background
    if (document.id) {
      Promise.resolve().then(async () => {
        try {
          const result = await documentHandler.deleteDocumentEmbedding(document.id.toString());
          console.log(result);
        } catch (error) {
          console.error('Failed to delete document from RAG backend:', error);
        }
      });
    }

    revalidatePath('/documents');
    return createSuccessResponse(response);
  } catch (error) {
    return createErrorResponse(error instanceof Error ? error : new Error('删除文档失败'));
  }
}

export async function deleteEmbedding(id: string): Promise<ActionResponse<void>> {
  try {
    const document = await prisma.document.findUnique({
      where: { id: id },
      select: { id: true }
    });

    if (!document) {
      return createErrorResponse(new AppError('文档不存在或没有嵌入', ErrorCodes.NOT_FOUND));
    }

    const result = await documentHandler.deleteDocumentEmbedding(document.id.toString());
    console.log(result);
    if (result) {
      const updatedDocument = await prisma.document.update({
        where: { id: id },
        data: {
          embedderConfig: {
            processingStatus: DocProcessingStatus.NONE,
            processingError: '',
            processingMeta: '',
            embeddingUpdatedAt: new Date()
          }
        }
      });
      console.log(updatedDocument);
    }
    else {
      const updatedDocument = await prisma.document.update({
        where: { id: id },
        data: {
          embedderConfig: {
            processingStatus: DocProcessingStatus.FAILED,
            processingError: '删除失败',
            embeddingUpdatedAt: new Date()
          }
        }
      });
      console.log(updatedDocument);
    }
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
    return createErrorResponse(new AppError('请选择文件', ErrorCodes.VALIDATION_ERROR));
  }

  const fileType = file.name.split('.').pop()?.toLowerCase() || '';

  if (!StorageConfig.SUPPORTED_FILE_TYPES.includes(fileType as any)) {
    return createErrorResponse(new AppError(`不支持的文件类型。支持的类型: ${StorageConfig.SUPPORTED_FILE_TYPES.join(', ')}`, ErrorCodes.VALIDATION_ERROR));
  }

  if (file.size > StorageConfig.MAX_FILE_SIZE) {
    return createErrorResponse(new AppError('文件大小不能超过5MB', ErrorCodes.VALIDATION_ERROR));
  }

  try {
    const storagePath = StorageConfig.UPLOAD_DIR;
 
    const { filePath, fileName, fileSize } = await saveFile(file, storagePath);
    const fullAbsolutePath = path.join(storagePath, filePath)
    console.log(fullAbsolutePath);
    const documentData: Prisma.DocumentCreateInput = {
      title: fileName,
      content: '',
      summary: '',
      filePath,
      fileName,
      fileSize,
      fileType,
      tags: '',
      isDeleted: false,
      hashId: '',
      embedderConfig: {
        processingStatus: DocProcessingStatus.PENDING,
        contentLength: 0,
        embeddingCreatedAt: new Date(),
        embeddingUpdatedAt: new Date()
      }
    };

    const newDocument = await prisma.document.create({
      data: documentData
    });

    // Send document to Python backend via RPC in background
    Promise.resolve().then(async () => {
      try {
        await documentHandler.handleDocumentEmbedding(newDocument, '');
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
        id: id,
        isDeleted: false
      }
    });

    if (!document) {
      return createErrorResponse(new AppError('文档不存在', ErrorCodes.NOT_FOUND));
    }

    if (!document.filePath) {
      // For text documents without files, return the content directly
      return createSuccessResponse({
        content: document.content || '',
        fileName: `${document.title}.txt`,
        fileType: 'text'
      });
    }

    const fullPath = documentHandler.getDocumentFullPath(document);

    if (!fs.existsSync(fullPath)) {
      return createErrorResponse(new AppError('文件不存在', ErrorCodes.NOT_FOUND));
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
        id: id,
        isDeleted: false
      }
    });
 
    if (!document) {
      return createErrorResponse(new AppError('文档不存在', ErrorCodes.NOT_FOUND));
    }

    // Update document status to PENDING before starting reembedding
    await prisma.document.update({
      where: { id: id },
      data: {
        embedderConfig: {
          processingStatus: DocProcessingStatus.PENDING,
          processingError: '',
          processingMeta: '',
          embeddingUpdatedAt: new Date()
        }
      }
    });


    Promise.resolve().then(async () => {
      try {
        console.log('Reembedding document:', id);
        const result = await documentHandler.updateDocumentEmbedding(document, '', {
          isUpdate: true,
          source_type: document.fileType ?? 'text'
        });
        console.log(result);
        console.log('Document reembedding completed for id:', id);

        if (result) {
         await prisma.document.update({
            where: { id: document.id },
            data: {
              embedderConfig: {
                processingStatus: DocProcessingStatus.PROCESSED,
                processingError: '',
                processingMeta: '',
                embeddingUpdatedAt: new Date()
              }
            }
          });
        }
        else {
          await prisma.document.update({
            where: { id: document.id },
            data: {
              embedderConfig: {
                processingStatus: DocProcessingStatus.FAILED,
                processingError: '重新嵌入失败',
                processingMeta: '',
                embeddingUpdatedAt: new Date()
              }
            }
          });
        }

      } catch (error) {
        console.error('Failed to re-embed document:', error);
      }
    });

    return createSuccessResponse(document);
  } catch (error) {
    return createErrorResponse(error instanceof Error ? error : new Error('重新嵌入文档失败'));
  }
}

// Update document folder
export async function updateDocumentFolder(
  id: string,
  parentId: string | null
): Promise<ActionResponse<Document>> {
  try {
    const documentData: Prisma.DocumentUpdateInput = {
      parent: parentId ? { connect: { id: parentId } } : { disconnect: true }
    };

    const updatedDocument = await prisma.document.update({
      where: {
        id: id,
        isDeleted: false
      },
      data: documentData
    });

    revalidatePath('/documents');
    return createSuccessResponse(updatedDocument);
  } catch (error) {
    return createErrorResponse(error instanceof Error ? error : new Error('更新文档文件夹失败'));
  }
}

export async function createFolder(title: string, parentId?: number | null): Promise<ActionResponse<Document>> {
  try {
    const folderData: DocumentForm = {
      title,
      isFolder: true,
      parentId: parentId ?? null,
      fileType: 'folder'
    };

    return await createDocument(folderData);
  } catch (error) {
    console.error('Create folder error:', error);
    return createErrorResponse(error instanceof Error ? error : new Error('创建文件夹失败'));
  }
}

export async function getDocumentPath(id: string): Promise<ActionResponse<DocumentPathItem[]>> {
  try {
    const path: DocumentPathItem[] = [];
    let currentDoc = await prisma.document.findUnique({
      where: {
        id: id,
        isDeleted: false
      },
      select: {
        id: true,
        title: true,
        parent: {
          select: {
            id: true
          }
        }
      }
    });

    if (!currentDoc) {
      return createErrorResponse(new AppError('文档不存在', ErrorCodes.NOT_FOUND));
    }

    path.unshift({ id: currentDoc.id, title: currentDoc.title });

    while (currentDoc.parent?.id) {
      currentDoc = await prisma.document.findUnique({
        where: {
          id: currentDoc.parent.id,
          isDeleted: false
        },
        select: {
          id: true,
          title: true,
          parent: {
            select: {
              id: true
            }
          }
        }
      });

      if (!currentDoc) break;
      path.unshift({ id: currentDoc.id, title: currentDoc.title });
    }

    return createSuccessResponse(path);
  } catch (error) {
    console.error('Failed to fetch document path:', error);
    return createErrorResponse(error instanceof Error ? error : new Error('获取文档路径失败'));
  }
}

export async function searchDocuments(query: string) {
  try {
    const user = await getCurrentUser();  
    const userData = user.data;
    const response = await documentHandler.searchDocuments(query, {
      user_id: userData?.id ?? 'admin',
      embedder_id: userData?.settings?.embeddingModelId ?? 'alibaba:text-embedding-v3'
    });

    console.log(response);
    return response;
  } catch (error) {
    console.error('Error searching documents:', error);
    return createErrorResponse(error instanceof Error ? error : new Error('搜索文档失败'));
  }
}

/**
 * Updates a document's processing status in the embedderConfig field
 * @param id Document ID
 * @param status Processing status
 * @param error Optional error message
 * @param meta Optional processing metadata
 */
export async function updateDocumentProcessingStatus(
  id: string,
  status: DocProcessingStatus,
  error: string = '',
  meta: string = ''
): Promise<ActionResponse<Document>> {
  try {
    // First get the current document to preserve existing embedderConfig values
    const currentDoc = await prisma.document.findUnique({
      where: { id }
    });

    if (!currentDoc) {
      return createErrorResponse(new Error('Document not found'));
    }

    // Parse existing embedderConfig or create a new one
    let currentConfig: any = {};
    if (currentDoc.embedderConfig) {
      currentConfig = typeof currentDoc.embedderConfig === 'string' 
        ? JSON.parse(currentDoc.embedderConfig) 
        : currentDoc.embedderConfig;
    }

    // Update the embedderConfig with new values
    const updatedConfig = {
      ...currentConfig,
      processingStatus: status,
      processingError: error,
      processingMeta: meta,
      embeddingUpdatedAt: new Date()
    };

    // Update the document with the new embedderConfig
    const updatedDocument = await prisma.document.update({
      where: { id },
      data: {
        embedderConfig: updatedConfig as Prisma.InputJsonValue
      }
    });

    return createSuccessResponse(updatedDocument);
  } catch (error) {
    return createErrorResponse(error instanceof Error ? error : new Error('更新文档处理状态失败'));
  }
}
