'use client';

import { useRouter } from 'next/navigation';
import { App } from 'antd';
import { useEffect, useState } from 'react';
import DocumentEditor from '@/app/components/DocumentEditor';
import { getDocument, updateDocument } from '@/app/actions/documents';
import type { DocumentForm as ServerDocumentForm } from '@/app/actions/documents';

interface EditorDocumentForm {
  content: string;
  fileType?: string;
  tags?: string;
}

export default function EditDocument({ params }: { params: { id: string } }) {
  const router = useRouter();
  const { message } = App.useApp();
  const [initialValues, setInitialValues] = useState<EditorDocumentForm | null>(null);
  const [isMarkdownMode, setIsMarkdownMode] = useState(false);

  useEffect(() => {
    loadDocument();
  }, []);

  const loadDocument = async () => {
    try {
      const response = await getDocument(params.id);
      if (response.success && response.data) {
        setInitialValues({
          content: response.data.content || '',
          fileType: response.data.fileType || undefined,
          tags: response.data.tags || undefined,
        });
        setIsMarkdownMode(response.data.fileType === 'markdown');
      } else {
        message.error(response.error || '加载文档失败');
        router.push('/documents');
      }
    } catch (error) {
      message.error('加载文档失败');
      router.push('/documents');
    }
  };

  const handleSubmit = async (values: EditorDocumentForm) => {
    const serverValues: ServerDocumentForm = {
      ...values,
      title: '', // 保持原有标题
      fileType: isMarkdownMode ? 'markdown' : 'richtext'
    };

    const data = await updateDocument(params.id, serverValues);
    if (data.success) {
      message.success('文档更新成功');
      router.push(`/documents/${params.id}`);
    } else {
      message.error(data.error || '更新文档失败');
    }
  };

  if (!initialValues) {
    return null; // or a loading spinner
  }

  return (
    <DocumentEditor
      initialValues={initialValues}
      onSubmit={handleSubmit}
      submitButtonText="Update"
      title="Edit Document"
      onCancel={() => router.push(`/documents/${params.id}`)}
      isMarkdownMode={isMarkdownMode}
    />
  );
} 