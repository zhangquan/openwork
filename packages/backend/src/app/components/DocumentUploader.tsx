import { Upload, App } from 'antd';
import { UploadOutlined } from '@ant-design/icons';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { uploadDocument } from '@/app/actions/documents';
import styles from '../documents/new/page.module.css';

export default function DocumentUploader() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const { message } = App.useApp();

  const handleUpload = async (file: File) => {
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      
      const response = await uploadDocument(formData);

      if (response.success) {
        message.success('上传成功');
        router.push('/documents');
      } else {
        console.log('response', response)
        message.error(response.error || '上传失败');
      }
    } catch (error) {
      console.log('error', error)
      message.error('上传失败');
    } finally {
      setLoading(false);
    }
    return false; // Prevent default upload behavior
  };

  return (
    <div className={styles.uploadContainer}>
      <Upload.Dragger
        name="file"
        multiple={false}
        customRequest={({ file }) => handleUpload(file as File)}
        showUploadList={false}
        accept=".txt,.md,.json,.csv,.xml,.html,.htm,.doc,.docx,.pdf"
        disabled={loading}
      >
        <p className="ant-upload-drag-icon">
          <UploadOutlined className={loading ? styles.uploading : ''} spin={loading} />
        </p>
        <p className="ant-upload-text">
          {loading ? '正在上传...' : '点击或拖拽文件到此区域上传'}
        </p>
        <p className="ant-upload-hint">
          支持 .txt, .md, .json, .csv, .xml, .html, .doc, .docx, .pdf 等文件格式
          <br />
          文件大小不能超过5MB
        </p>
      </Upload.Dragger>
    </div>
  );
} 