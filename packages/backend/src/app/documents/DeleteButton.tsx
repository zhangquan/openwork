'use client';

import { Button, Popconfirm, App } from 'antd';
import { DeleteOutlined } from '@ant-design/icons';
import { deleteDocument } from '@/app/actions/documents';
import { useRouter } from 'next/navigation';

interface DeleteButtonProps {
  documentId: string;
}

export default function DeleteButton({ documentId }: DeleteButtonProps) {
  const router = useRouter();
  const { message } = App.useApp();

  const handleDelete = async () => {
    try {
      const data = await deleteDocument(documentId);
      console.log('data', data)
      if (data.success) {
        message.success('删除成功');
        router.refresh();
      } else {
        message.error(data.error || '删除失败');
      }
    } catch (error) {
      message.error('删除失败');
    }
  };

  return (
    <Popconfirm
      title="确定要删除这个文档吗？"
      onConfirm={handleDelete}
      okText="确定"
      cancelText="取消"
    >
      <Button danger icon={<DeleteOutlined />}>
        删除
      </Button>
    </Popconfirm>
  );
} 