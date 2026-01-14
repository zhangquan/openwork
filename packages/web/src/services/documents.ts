// Document service for handling document operations
import { Document } from '@/store/documents';
import { API_CONFIG } from '@/config/api';

interface ActionResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export async function uploadDocument(formData: FormData): Promise<ActionResponse<Document>> {
  try {
    const response = await fetch(`${API_CONFIG.BASE_URL}/api/documents/upload`, {
      method: 'POST',
      body: formData,
    });
    
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Upload error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Upload failed',
    };
  }
}

export async function downloadDocument(documentId: string): Promise<ActionResponse<{
  content: string;
  fileName: string;
  fileType: string;
}>> {
  try {
    const response = await fetch(`${API_CONFIG.BASE_URL}/api/documents/${documentId}/download`);
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Download error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Download failed',
    };
  }
} 