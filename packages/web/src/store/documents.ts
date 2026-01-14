import { create, StateCreator } from 'zustand';
import { ActionResponse } from '@/lib/response-handle';
import { API_CONFIG } from '@/config/api';

export interface Document {
  id: string;
  title: string;
  content: string | null;
  summary: string | null;
  fileType?: string | null;
  tags?: string | null;
  createdAt: Date;
  updatedAt: Date;
  filePath?: string | null;
  fileName?: string | null;
  fileSize?: number | null;
  isDeleted?: boolean;
  embeddingStatus?: string | null;
  isFolder: boolean;
  parentId?: string | null;
  children?: Document[];
  score?: number;
  embedderId?: string;
  embeddingUpdatedAt?: string;
}

export interface DocumentPathItem {
  id: string;
  title: string;
}

interface DocumentsState {
  documents: Document[];
  currentFolder: Document | null;
  documentPath: DocumentPathItem[];
  loading: boolean;
  total: number;
  currentPage: number;
  pageSize: number;
  error: string | null;

  // Actions
  setDocuments: (documents: Document[]) => void;
  setCurrentFolder: (folder: Document | null) => void;
  setDocumentPath: (path: DocumentPathItem[]) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setPagination: (page: number, size: number, total: number) => void;

  // API Methods
  getDocuments: (page?: number, size?: number, parentId?: string | null, filter?: { excludeFolders?: boolean }) => Promise<void>;
  getDocument: (id: string) => Promise<ActionResponse<Document>>;
  createDocument: (data: Partial<Document>) => Promise<ActionResponse<Document>>;
  updateDocument: (id: string, data: Partial<Document>) => Promise<ActionResponse<Document>>;
  deleteDocument: (id: string) => Promise<ActionResponse<void>>;
  createFolder: (title: string, parentId: string | null) => Promise<ActionResponse<Document>>;
  getDocumentPath: (id: string) => Promise<ActionResponse<DocumentPathItem[]>>;
  searchDocuments: (query: string) => Promise<ActionResponse<{ data: Document[]; total: number }>>;
  uploadDocument: (file: File, title?: string, parentId?: string | null) => Promise<ActionResponse<Document>>;
  downloadDocument: (id: string) => Promise<void>;
  reembedDocument: (id: string) => Promise<ActionResponse<Document>>;
  deleteDocumentEmbedding: (id: string) => Promise<ActionResponse<void>>;
  moveDocument: (id: string, targetFolderId: string | null) => Promise<ActionResponse<Document>>;
}

const useDocumentsStore = create<DocumentsState>((set: any, get: any) => ({
  documents: [],
  currentFolder: null,
  documentPath: [],
  loading: false,
  total: 0,
  currentPage: 1,
  pageSize: 10,
  error: null,

  // State setters
  setDocuments: (documents: Document[]) => set({ documents }),
  setCurrentFolder: (folder: Document | null) => set({ currentFolder: folder }),
  setDocumentPath: (path: DocumentPathItem[]) => set({ documentPath: path }),
  setLoading: (loading: boolean) => set({ loading }),
  setError: (error: string | null) => set({ error }),
  setPagination: (page: number, size: number, total: number) => set({ currentPage: page, pageSize: size, total }),

  // API Methods
  getDocuments: async (page = 1, size = 10, parentId: string | null = null, filter?: { excludeFolders?: boolean }) => {
    set({ loading: true, error: null });
    try {
      const response = await fetch(`${API_CONFIG.BASE_URL}/api/documents?page=${page}&size=${size}${parentId ? `&parentId=${parentId}` : ''}${filter?.excludeFolders ? '&excludeFolders=true' : ''}`);
      const data = await response.json();
      
      if (data.success) {
        set({
          documents: data.data.data.map((doc: Document) => ({
            ...doc,
            createdAt: new Date(doc.createdAt),
            updatedAt: new Date(doc.updatedAt),
            isFolder: doc.fileType === 'folder'
          })),
          total: data.data.total,
          currentPage: page,
          pageSize: size
        });
      } else {
        set({ error: data.error || '获取文档失败' });
      }
    } catch (error) {
      set({ error: '获取文档失败' });
    } finally {
      set({ loading: false });
    }
  },

  getDocument: async (id: string) => {
    try {
      const response = await fetch(`${API_CONFIG.BASE_URL}/api/documents/${id}`);
      const data = await response.json();
      if (data.success) {
        const document = {
          ...data.data,
          createdAt: new Date(data.data.createdAt),
          updatedAt: new Date(data.data.updatedAt),
          isFolder: data.data.fileType === 'folder'
        };
        return { success: true, data: document };
      }
      return { success: false, error: data.error || '获取文档失败' };
    } catch (error) {
      return { success: false, error: '获取文档失败' };
    }
  },

  createDocument: async (data: Partial<Document>) => {
    try {
      const response = await fetch(`${API_CONFIG.BASE_URL}/api/documents`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      return await response.json();
    } catch (error) {
      return { success: false, error: '创建文档失败' };
    }
  },

  updateDocument: async (id: string, data: Partial<Document>) => {
    try {
      const response = await fetch(`${API_CONFIG.BASE_URL}/api/documents/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      return await response.json();
    } catch (error) {
      return { success: false, error: '更新文档失败' };
    }
  },

  deleteDocument: async (id: string) => {
    try {
      const response = await fetch(`${API_CONFIG.BASE_URL}/api/documents/${id}`, {
        method: 'DELETE'
      });
      return await response.json();
    } catch (error) {
      return { success: false, error: '删除文档失败' };
    }
  },

  createFolder: async (title: string, parentId: string | null) => {
    try {
      const response = await fetch(`${API_CONFIG.BASE_URL}/api/documents`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          parentId,
          fileType: 'folder'
        })
      });
      return await response.json();
    } catch (error) {
      return { success: false, error: '创建文件夹失败' };
    }
  },

  getDocumentPath: async (id: string) => {
    try {
      const response = await fetch(`${API_CONFIG.BASE_URL}/api/documents/${id}/path`);
      const data = await response.json();
      if (data.success) {
        set({ documentPath: data.data });
      }
      return data;
    } catch (error) {
      return { success: false, error: '获取文档路径失败' };
    }
  },

  searchDocuments: async (query: string) => {
    try {
      const response = await fetch(`${API_CONFIG.BASE_URL}/api/documents/search?q=${encodeURIComponent(query)}`);
      return await response.json();
    } catch (error) {
      return { success: false, error: '搜索文档失败' };
    }
  },

  uploadDocument: async (file: File, title?: string, parentId?: string | null) => {
    try {
      const formData = new FormData();
      formData.append('file', file);
      if (title) formData.append('title', title);
      if (parentId) formData.append('parentId', parentId);
      
      const response = await fetch(`${API_CONFIG.BASE_URL}/api/documents/upload`, {
        method: 'POST',
        body: formData
      });
      return await response.json();
    } catch (error) {
      return { success: false, error: '上传文档失败' };
    }
  },

  downloadDocument: async (id: string) => {
    window.open(`${API_CONFIG.BASE_URL}/api/documents/${id}/download`, '_blank');
  },

  reembedDocument: async (id: string) => {
    try {
      const response = await fetch(`${API_CONFIG.BASE_URL}/api/documents/${id}/reembed`, {
        method: 'POST'
      });
      return await response.json();
    } catch (error) {
      return { success: false, error: '重新嵌入文档失败' };
    }
  },

  deleteDocumentEmbedding: async (id: string) => {
    try {
      const response = await fetch(`${API_CONFIG.BASE_URL}/api/documents/${id}/embedding`, {
        method: 'DELETE'
      });
      return await response.json();
    } catch (error) {
      return { success: false, error: '删除文档嵌入失败' };
    }
  },

  moveDocument: async (id: string, targetFolderId: string | null) => {
    try {
      const response = await fetch(`${API_CONFIG.BASE_URL}/api/documents/${id}/move`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ parentId: targetFolderId })
      });
      return await response.json();
    } catch (error) {
      return { success: false, error: '移动文档失败' };
    }
  }
}));

export default useDocumentsStore; 