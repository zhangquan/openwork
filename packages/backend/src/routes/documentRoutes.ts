import express from 'express';
import { prisma } from '../lib/prisma';
import { createSuccessResponse, createErrorResponse } from '../lib/response-handler';
import { saveFile, deleteFile } from '../lib/file-storage';

import { DocProcessingStatus } from '../types/doc';
import documentHandler from '../lib/document-embed';
import path from 'path';
import fs from 'fs';
import multer from 'multer';

const router = express.Router();
const upload = multer({ dest: 'uploads/' });

/**
 * Get a document by ID
 */
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const document = await prisma.document.findUnique({
      where: { id }
    });
    
    if (!document) {
      return res.status(404).json(createErrorResponse('Document not found'));
    }
    
    return res.json(createSuccessResponse(document));
  } catch (error: any) {
    return res.status(500).json(createErrorResponse(`Failed to get document: ${error.message}`));
  }
});

/**
 * Get documents with pagination
 */
router.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const pageSize = parseInt(req.query.pageSize as string) || 10;
    const parentId = req.query.parentId as string || null;
    const excludeFolders = req.query.excludeFolders === 'true';
    
    const skip = (page - 1) * pageSize;
    
    // Build where clause
    const where: any = {};
    if (parentId) {
      where.parentId = parentId;
    } else {
      where.parentId = null; // Root level documents
    }
    
    if (excludeFolders) {
      where.isFolder = false;
    }
    
    // Get documents with count of children
    const [documents, total] = await Promise.all([
      prisma.document.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { updatedAt: 'desc' },
        include: {
          _count: {
            select: { children: true }
          }
        }
      }),
      prisma.document.count({ where })
    ]);
    
    // Format the response
    const formattedDocuments = documents.map(doc => ({
      ...doc,
      childCount: doc._count?.children || 0
    }));
    
    return res.json(createSuccessResponse({
      data: formattedDocuments,
      total
    }));
  } catch (error: any) {
    return res.status(500).json(createErrorResponse(`Failed to get documents: ${error.message}`));
  }
});

/**
 * Create a document
 */
router.post('/', async (req, res) => {
  try {
    const {
      title,
      content,
      summary,
      tags,
      fileType,
      filePath,
      fileName,
      fileSize,
      parentId,
      isFolder
    } = req.body;
    
    // Generate summary if content is provided but summary is not
    let documentSummary = summary;
    if (content && !summary) {
      // Take first 200 characters as summary
      documentSummary = content.substring(0, 200);
      if (content.length > 200) {
        documentSummary += '...';
      }
    }
    
    // Generate a hash ID for the document
    const crypto = require('crypto');
    const hashId = crypto.createHash('md5').update(content || title || '').digest('hex');
    
    const document = await prisma.document.create({
      data: {
        title,
        content,
        summary: documentSummary,
        tags,
        fileType,
        filePath,
        fileName,
        fileSize,
        parentId,
        isFolder: isFolder || false,
        hashId
      }
    });
    
    return res.status(201).json(createSuccessResponse(document));
  } catch (error: any) {
    return res.status(500).json(createErrorResponse(`Failed to create document: ${error.message}`));
  }
});

/**
 * Update a document
 */
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const {
      title,
      content,
      summary,
      tags,
      fileType,
      filePath,
      fileName,
      fileSize,
      parentId,
      isFolder
    } = req.body;
    
    // Check if document exists
    const existingDocument = await prisma.document.findUnique({
      where: { id }
    });
    
    if (!existingDocument) {
      return res.status(404).json(createErrorResponse('Document not found'));
    }
    
    // Generate summary if content is provided but summary is not
    let documentSummary = summary;
    if (content && !summary) {
      // Take first 200 characters as summary
      documentSummary = content.substring(0, 200);
      if (content.length > 200) {
        documentSummary += '...';
      }
    }
    
    const document = await prisma.document.update({
      where: { id },
      data: {
        title,
        content,
        summary: documentSummary,
        tags,
        fileType,
        filePath,
        fileName,
        fileSize,
        parentId,
        isFolder: isFolder || false
      }
    });
    
    return res.json(createSuccessResponse(document));
  } catch (error: any) {
    return res.status(500).json(createErrorResponse(`Failed to update document: ${error.message}`));
  }
});

/**
 * Move a document to a different folder
 */
router.put('/:id/move', async (req, res) => {
  try {
    const { id } = req.params;
    const { parentId } = req.body;
    
    // Check if document exists
    const existingDocument = await prisma.document.findUnique({
      where: { id }
    });
    
    if (!existingDocument) {
      return res.status(404).json(createErrorResponse('Document not found'));
    }
    
    // If parentId is provided, check if target folder exists
    if (parentId) {
      const targetFolder = await prisma.document.findUnique({
        where: { id: parentId }
      });
      
      if (!targetFolder) {
        return res.status(404).json(createErrorResponse('Target folder not found'));
      }
      
      if (!targetFolder.isFolder) {
        return res.status(400).json(createErrorResponse('Target is not a folder'));
      }
      
      // Check for circular reference (can't move a folder into its own descendant)
      if (existingDocument.isFolder) {
        // Get all descendant folders
        const checkCircularReference = async (folderId: string, targetId: string): Promise<boolean> => {
          if (folderId === targetId) {
            return true;
          }
          
          const children = await prisma.document.findMany({
            where: { parentId: folderId, isFolder: true }
          });
          
          for (const child of children) {
            if (await checkCircularReference(child.id, targetId)) {
              return true;
            }
          }
          
          return false;
        };
        
        if (await checkCircularReference(id, parentId)) {
          return res.status(400).json(createErrorResponse('Cannot move a folder into its own descendant'));
        }
      }
    }
    
    // Update the document's parentId
    const document = await prisma.document.update({
      where: { id },
      data: { parentId }
    });
    
    return res.json(createSuccessResponse(document));
  } catch (error: any) {
    return res.status(500).json(createErrorResponse(`Failed to move document: ${error.message}`));
  }
});

/**
 * Delete a document
 */
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if document exists
    const document = await prisma.document.findUnique({
      where: { id },
      include: {
        children: true
      }
    });
    
    if (!document) {
      return res.status(404).json(createErrorResponse('Document not found'));
    }
    
    // If it's a folder, check if it has children
    if (document.isFolder && document.children.length > 0) {
      return res.status(400).json(createErrorResponse('Cannot delete folder with documents inside'));
    }
    
    // If document has a file, delete it from storage
    if (document.filePath) {
      try {
        await deleteFile(document.filePath);
      } catch (error) {
        console.error('Error deleting file:', error);
        // Continue with document deletion even if file deletion fails
      }
    }
    
    // Delete document from database
    await prisma.document.delete({
      where: { id }
    });
    
    return res.json(createSuccessResponse(document));
  } catch (error: any) {
    return res.status(500).json(createErrorResponse(`Failed to delete document: ${error.message}`));
  }
});

/**
 * Upload a document
 */
router.post('/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json(createErrorResponse('No file uploaded'));
    }
    
    const file = req.file;
    const { title, parentId } = req.body;
    
    // Save file to permanent storage
    const fileName = file.originalname;
    const fileType = file.mimetype;
    const fileSize = file.size;
    
    // Create a File-like object from the multer file
    const fileData = {
      name: fileName,
      type: fileType,
      size: fileSize,
      arrayBuffer: async () => {
        return fs.promises.readFile(file.path).then(buffer => buffer.buffer);
      }
    };
    
    // Save file to storage
    const storagePath = path.join(process.cwd(), 'uploads');
    const savedFile = await saveFile(fileData as unknown as File, storagePath);
    
    // Generate a hash ID for the document
    const crypto = require('crypto');
    const fileContent = await fs.promises.readFile(file.path);
    const hashId = crypto.createHash('md5').update(fileContent).digest('hex');
    
    // Create document in database
    const document = await prisma.document.create({
      data: {
        title: title || fileName,
        fileType,
        filePath: savedFile.filePath,
        fileName,
        fileSize,
        parentId: parentId || null,
        isFolder: false,
        hashId,
        embedderConfig: {
          processingStatus: DocProcessingStatus.PENDING
        }
      }
    });
    
    // Clean up temporary file
    fs.unlinkSync(file.path);
    
    // Process document in background (embedding, etc.)
    Promise.resolve().then(async () => {
      try {
        await documentHandler.handleDocumentEmbedding(document, {
          source_type: document.fileType || 'text'
        });
      } catch (error) {
        console.error('Failed to process document:', error);
        // Update document status to FAILED
        await prisma.document.update({
          where: { id: document.id },
          data: {
            embedderConfig: {
              processingStatus: DocProcessingStatus.FAILED,
              processingError: error instanceof Error ? error.message : 'Unknown error',
              processingMeta: '',
              embeddingUpdatedAt: new Date()
            }
          }
        });
      }
    });
    
    return res.status(201).json(createSuccessResponse(document));
  } catch (error: any) {
    return res.status(500).json(createErrorResponse(`Failed to upload document: ${error.message}`));
  }
});

/**
 * Download a document
 */
router.get('/:id/download', async (req, res) => {
  try {
    const { id } = req.params;
    
    const document = await prisma.document.findUnique({
      where: { id }
    });
    
    if (!document) {
      return res.status(404).json(createErrorResponse('Document not found'));
    }
    
    if (!document.filePath) {
      return res.status(400).json(createErrorResponse('Document has no associated file'));
    }
    
    const fullPath = documentHandler.getDocumentFullPath(document);
    
    if (!fs.existsSync(fullPath)) {
      return res.status(404).json(createErrorResponse('File not found on server'));
    }
    
    res.download(fullPath, document.fileName || 'document');
  } catch (error: any) {
    return res.status(500).json(createErrorResponse(`Failed to download document: ${error.message}`));
  }
});

/**
 * Search documents
 */
router.get('/search', async (req, res) => {
  try {
    const { query } = req.query;
    
    if (!query || typeof query !== 'string') {
      return res.status(400).json(createErrorResponse('Search query is required'));
    }
    
    const documents = await prisma.document.findMany({
      where: {
        OR: [
          { title: { contains: query } },
          { content: { contains: query } },
          { summary: { contains: query } },
          { tags: { contains: query } }
        ]
      },
      orderBy: { updatedAt: 'desc' }
    });
    
    return res.json(createSuccessResponse(documents));
  } catch (error: any) {
    return res.status(500).json(createErrorResponse(`Failed to search documents: ${error.message}`));
  }
});

/**
 * Re-embed a document
 */
router.post('/:id/reembed', async (req, res) => {
  try {
    const { id } = req.params;
    
    const document = await prisma.document.findUnique({
      where: {
        id,
        isDeleted: false
      }
    });
 
    if (!document) {
      return res.status(404).json(createErrorResponse('Document not found'));
    }

    // Update document status to PENDING before starting reembedding
    await prisma.document.update({
      where: { id },
      data: {
        embedderConfig: {
          processingStatus: DocProcessingStatus.PENDING,
          processingError: '',
          processingMeta: '',
          embeddingUpdatedAt: new Date()
        }
      }
    });

    // Process document reembedding in background
    Promise.resolve().then(async () => {
      try {
        console.log('Reembedding document:', id);
        
        const result = await documentHandler.updateDocumentEmbedding(document, {
          isUpdate: true,
          source_type: document.fileType || 'text'
        });
        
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
        } else {
          await prisma.document.update({
            where: { id: document.id },
            data: {
              embedderConfig: {
                processingStatus: DocProcessingStatus.FAILED,
                processingError: 'Reembedding failed',
                processingMeta: '',
                embeddingUpdatedAt: new Date()
              }
            }
          });
        }
      } catch (error) {
        console.error('Failed to re-embed document:', error);
        await prisma.document.update({
          where: { id: document.id },
          data: {
            embedderConfig: {
              processingStatus: DocProcessingStatus.FAILED,
              processingError: error instanceof Error ? error.message : 'Unknown error',
              processingMeta: '',
              embeddingUpdatedAt: new Date()
            }
          }
        });
      }
    });

    return res.json(createSuccessResponse(document));
  } catch (error: any) {
    return res.status(500).json(createErrorResponse(`Failed to reembed document: ${error.message}`));
  }
});

/**
 * Delete document embedding
 */
router.delete('/:id/embedding', async (req, res) => {
  try {
    const { id } = req.params;
    
    const document = await prisma.document.findUnique({
      where: { id },
      select: { id: true }
    });

    if (!document) {
      return res.status(404).json(createErrorResponse('Document not found or has no embedding'));
    }

    const result = await documentHandler.deleteDocumentEmbedding(document.id);
    
    if (result) {
      await prisma.document.update({
        where: { id },
        data: {
          embedderConfig: {
            processingStatus: DocProcessingStatus.NONE,
            processingError: '',
            processingMeta: '',
            embeddingUpdatedAt: new Date()
          }
        }
      });
    } else {
      await prisma.document.update({
        where: { id },
        data: {
          embedderConfig: {
            processingStatus: DocProcessingStatus.FAILED,
            processingError: 'Deletion failed',
            embeddingUpdatedAt: new Date()
          }
        }
      });
    }
    
    return res.json(createSuccessResponse(undefined));
  } catch (error: any) {
    return res.status(500).json(createErrorResponse(`Failed to delete document embedding: ${error.message}`));
  }
});

/**
 * Get document path (breadcrumb)
 */
router.get('/:id/path', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Define the document path item interface
    interface DocumentPathItem {
      id: string;
      title: string;
    }
    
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
      return res.status(404).json(createErrorResponse('Document not found'));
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

    return res.json(createSuccessResponse(path));
  } catch (error: any) {
    return res.status(500).json(createErrorResponse(`Failed to fetch document path: ${error.message}`));
  }
});


export default router;