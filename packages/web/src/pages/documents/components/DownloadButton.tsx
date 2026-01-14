import { downloadDocument } from '@/services/documents';
import { Button } from 'antd';
import { DownloadOutlined } from '@ant-design/icons';

interface DownloadButtonProps {
  documentId: string;
  className?: string;
}

interface ActionResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export default function DownloadButton({ documentId, className }: DownloadButtonProps) {
  const handleDownload = async () => {
    try {
      const response = await downloadDocument(documentId);
      if (!response.success || !response.data) {
        alert(response.error || '下载失败');
        return;
      }

      // Convert base64 to blob
      const binaryString = window.atob(response.data.content);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: response.data.fileType });

      // Create download link
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = response.data.fileName;
      document.body.appendChild(a);
      a.click();
      
      // Cleanup
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Download failed:', error);
      alert('下载失败');
    }
  };

  return (
    <Button
      onClick={handleDownload}
      icon={<DownloadOutlined />}
    >
      下载
    </Button>
  );
} 