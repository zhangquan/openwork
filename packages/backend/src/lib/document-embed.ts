import { prisma } from '@/lib/prisma';
import { ActionResponse, createSuccessResponse, createErrorResponse, AppError, ErrorCodes } from '@/lib/response-handler';
import { Document, Prisma } from '@prisma/client';
import { DocProcessingStatus, EmbedderConfig } from '@/types/doc';
import path from 'path';
import fs from 'fs';
// Using axios which is CommonJS compatible
import axios from 'axios';

// API Types
interface DocumentRPCMetadata {
  id: string;
  hashId: string;
  title: string;
  tags: string;
  fileType: string;
}

interface SearchResult {
  content: string;
  metadata: DocumentRPCMetadata;
  score: number;
}

interface SearchOptions {
  limit?: number;
  embedder_id?: string;
  filter?: Record<string, any>;
  user_id?: string;
  min_score?: number;
}

export class DocumentHandler {
  private apiBaseUrl: string;

  constructor(options: { apiBaseUrl?: string } = {}) {
    this.apiBaseUrl = options.apiBaseUrl || 'http://localhost:8000/api';
  }

  // Utility function for consistent path resolution
  private resolveFilePath(filePath: string): string {
    if (!filePath) return '';
    
    if (path.isAbsolute(filePath)) {
      return filePath;
    }
    
    if (filePath.startsWith('Users/')) {
      return '/' + filePath;
    }
    
    return path.join(process.cwd(), filePath);
  }

  // Get full absolute path from relative path
  getFullAbsolutePath(relativePath: string): string {
    if (!relativePath) return '';
    
    if (path.isAbsolute(relativePath)) {
      return relativePath;
    }
    
    return path.join(process.cwd(), relativePath);
  }

  // Get full path for a document
  getDocumentFullPath(document: Document): string {
    if (!document || !document.filePath) return '';
    return this.getFullAbsolutePath(document.filePath);
  }

  // Handle document embedding through HTTP API
  async handleDocumentEmbedding(
    document: Document & { embedderConfig?: EmbedderConfig | null },
    options: {
      isUpdate?: boolean;
      embedder_id?: string;
      source_type?: string;
    } = {}
  ): Promise<boolean> {
    try {
      // Get embedder_id from options or from document's embedderConfig
      const embedderConfig = document.embedderConfig ? 
        (typeof document.embedderConfig === 'string' ? 
          JSON.parse(document.embedderConfig) as EmbedderConfig : document.embedderConfig) : null;
      
      const embedderId = options.embedder_id || 
        (embedderConfig ? embedderConfig.embedderId : null) || 
        'alibaba:text-embedding-v3';

      // Ensure we have valid metadata
      const metadata: DocumentRPCMetadata = {
        id: document.id,
        hashId: document.hashId || '',
        title: document.title || '',
        tags: document.tags || '',
        fileType: document.fileType || 'text'
      };

      // Prepare request payload based on document type
      const payload: any = {
        meta_data: metadata,
        user_id: 'admin',
        doc_type: document.fileType ?? 'text',
        embedder_id: embedderId
      };

      // Handle different document types
      if (document.filePath) {
        // File-based document
        const filePath = this.getDocumentFullPath(document);
        if (!fs.existsSync(filePath)) {
          throw new Error(`File does not exist: ${filePath}`);
        }
        // For file-based documents, the Python API expects the file path in the content field
        payload.content = filePath;
      } else if (document.content) {
        // Text-based document
        payload.content = document.content;
      } else {
        throw new Error('Document must have either filePath or content');
      }

      const response = await axios.post(`${this.apiBaseUrl}/embed/add`, payload);
      
      if (!response.data || !response.data.doc_id) {
        throw new Error('Failed to get doc_id from document embedding');
      }

      return true;
    } catch (error) {
      console.error('Failed to handle document embedding:', error);
      throw error;
    }
  }

  async updateDocumentEmbedding(
    document: Document & { embedderConfig?: EmbedderConfig | null },
    options: {
      isUpdate?: boolean;
      embedder_id?: string;
      source_type?: string;
    } = {}
  ): Promise<boolean> {
    try {
      // Get embedder_id from options or from document's embedderConfig
      const embedderConfig = document.embedderConfig ? 
        (typeof document.embedderConfig === 'string' ? 
          JSON.parse(document.embedderConfig) as EmbedderConfig : document.embedderConfig) : null;
      
      const embedderId = options.embedder_id || 
        (embedderConfig ? embedderConfig.embedderId : null) || 
        'alibaba:text-embedding-v3';

      // Ensure we have valid metadata
      const metadata: DocumentRPCMetadata = {
        id: document.id,
        hashId: document.hashId || '',
        title: document.title || '',
        tags: document.tags || '',
        fileType: document.fileType || 'text'
      };

      // Prepare request payload based on document type
      const payload: any = {
        meta_data: metadata,
        user_id: 'admin',
        doc_type: document.fileType ?? 'text',
        embedder_id: embedderId
      };

      // Handle different document types
      if (document.filePath) {
        // File-based document
        const filePath = this.getDocumentFullPath(document);
        if (!fs.existsSync(filePath)) {
          throw new Error(`File does not exist: ${filePath}`);
        }
        // For file-based documents, the Python API expects the file path in the content field
        payload.content = filePath;
      } else if (document.content) {
        // Text-based document
        payload.content = document.content;
      } else {
        throw new Error('Document must have either filePath or content');
      }

      const response = await axios.post(`${this.apiBaseUrl}/embed/update`, payload);
      
      if (!response.data || !response.data.doc_id) {
        throw new Error('Failed to get doc_id from document embedding');
      }

      return true;
    } catch (error) {
      console.error('Failed to handle document embedding:', error);
      throw error;
    }
  }

  // Delete document embedding
  async deleteDocumentEmbedding(doc_id: string): Promise<boolean> {
    if (!doc_id) return false;
    
    try {
      const response = await axios.post(`${this.apiBaseUrl}/embed/delete`, {
        doc_id
      });
      
      return response.data?.success || false;
    } catch (error) {
      console.error('Failed to delete document embedding:', error);
      return false;
    }
  }

  // Check if document exists in RAG backend
  async checkDocumentExists(hashId: string): Promise<boolean> {
    try {
      const response = await axios.post(`${this.apiBaseUrl}/embed/exists`, {
        doc_id: hashId
      });
      
      return response.data?.exists || false;
    } catch (error) {
      console.error('Failed to check document existence:', error);
      return false;
    }
  }

  // Get document from RAG backend
  async getDocumentContent(hashId: string): Promise<{
    content: string;
    metadata: Record<string, any>;
  } | null> {
    try {
      // Note: The Python API doesn't have a /get endpoint exposed in the router
      // This is a placeholder implementation that would need to be updated
      // when the Python API adds a /get endpoint
      console.warn('getDocumentContent: /get endpoint not implemented in Python API');
      
      // Check if document exists first
      const exists = await this.checkDocumentExists(hashId);
      if (!exists) {
        return null;
      }
      
      // For now, return a minimal response
      return {
        content: '',
        metadata: { id: hashId }
      };
    } catch (error) {
      console.error('Failed to get document content:', error);
      return null;
    }
  }

  // Search documents using RAG
  async searchDocuments(query: string, options: SearchOptions = {}): Promise<ActionResponse<SearchResult[]>> {
    try {
      if (!query.trim()) {
        return createErrorResponse(
          new AppError('Search query cannot be empty', ErrorCodes.VALIDATION_ERROR)
        );
      }

      const response = await axios.post(`${this.apiBaseUrl}/embed/search`, {
        query,
        user_id: options.user_id ?? 'admin',
        limit: options.limit ?? 5,
        embedder_id: options.embedder_id ?? 'alibaba:multimodal-embedding-v1',
        filter_expr: options.filter ? JSON.stringify(options.filter) : undefined,
        min_score: options.min_score ?? 0.0
      });

      if (!response.data || !response.data.results) {
        return createErrorResponse(
          new AppError('No results found or search failed', ErrorCodes.NOT_FOUND)
        );
      }

      // Sort results by score in descending order
      const sortedResults = response.data.results.sort((a: SearchResult, b: SearchResult) => b.score - a.score);

      return createSuccessResponse(sortedResults);
    } catch (error) {
      console.error('Failed to search documents:', error);
      return createErrorResponse(
        new AppError(
          error instanceof Error ? error.message : 'Failed to search documents',
          ErrorCodes.NETWORK_ERROR
        )
      );
    }
  }

  // No need to close HTTP client
  close() {
    // Nothing to close for HTTP client
  }
}

const documentHandler = new DocumentHandler();

// Clean up when the module is unloaded
process.on('beforeExit', () => {
  documentHandler.close();
});

export default documentHandler; 