'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { App, message as antMessage } from 'antd';
import { useEffect } from 'react';
import { createDocument } from '@/app/actions/documents';
import styles from './page.module.css';

export default function NewDocument() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { message: contextMessage } = App.useApp();

  useEffect(() => {
    const createDefaultDocument = async () => {
      // 显示加载消息
      const loadingMessage = antMessage.loading('正在创建新文档...', 0);
      
      try {
        // 从 URL 参数获取文件类型，默认为 richtext
        const fileType = searchParams.get('type') || 'richtext';
        
        const defaultDoc = {
          title: '未命名文档',
          content: '',
          fileType: fileType,
          tags: ''
        };

        const data = await createDocument(defaultDoc);
        if (data.success && data.data) {
          loadingMessage(); // 关闭加载消息
          contextMessage.success('文档创建成功');
          // 跳转到新创建的文档
          router.push(`/documents/${data.data.id}`);
        } else {
          loadingMessage(); // 关闭加载消息
          contextMessage.error('创建文档失败: ' + data.error);
          router.push('/documents');
        }
      } catch (error) {
        loadingMessage(); // 关闭加载消息
        contextMessage.error('创建文档失败');
        router.push('/documents');
      }
    };

    createDefaultDocument();
  }, [router, contextMessage, searchParams]);

  // 显示加载状态
  return (
    <div className={styles.loadingContainer}>
      <div className={styles.loadingContent}>
        <div className={styles.loadingSpinner}></div>
        <p>正在创建新文档...</p>
      </div>
    </div>
  );
} 