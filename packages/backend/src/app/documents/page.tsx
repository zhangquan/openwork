'use client'
import { Button, List, Space, Tag, Pagination, App, Dropdown, Card } from 'antd';
import { useEffect, useState } from 'react';
import { EditOutlined, DeleteOutlined, PlusOutlined, ApartmentOutlined, FileOutlined, DownOutlined } from '@ant-design/icons';
import Link from 'next/link';
import styles from './page.module.css';
import { getDocuments } from '@/app/actions/documents';

import FileTypeIcon from '@/app/components/FileTypeIcon';
import { useRouter } from 'next/navigation';

interface Document {
  id: number;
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
}

export default function DocumentList() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const { message } = App.useApp();
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const fetchDocuments = async (page = currentPage, size = pageSize) => {
    setLoading(true);
    try {
      const data = await getDocuments(page, size);
      if (data.success && data.data) {
        setDocuments(data.data.data.map(doc => ({
          ...doc,
          createdAt: new Date(doc.createdAt),
          updatedAt: new Date(doc.updatedAt)
        })));
        setTotal(data.data.total);
      } else {
        message.error(data.error || '获取文档列表失败');
      }
    } catch (error) {
      message.error('获取文档列表失败');
    } finally {
      setLoading(false);
    }
  };

  const handlePageChange = (page: number, size?: number) => {
    setCurrentPage(page);
    if (size && size !== pageSize) {
      setPageSize(size);
    }
    fetchDocuments(page, size || pageSize);
  };

  useEffect(() => {
    fetchDocuments();
  }, []);

  const newDocumentItems = [
    {
      key: 'richtext',
      label: '富文本文档',
      onClick: () => router.push('/documents/new?type=richtext'),
    },
    {
      key: 'markdown',
      label: 'Markdown文档',
      onClick: () => router.push('/documents/new?type=markdown'),
    },
    {
      key: 'text',
      label: '纯文本文档',
      onClick: () => router.push('/documents/new?type=text'),
    },
  ];

  return (
    <div className={styles.container}>
      <Card className={styles.contentCard}>
        <div className={styles.header}>
          <h1 className={styles.title}>文档列表</h1>
          <Space size="middle">
            <Link href="/documents/new">
              <Button type="primary" size="large">
              新建文档
              </Button>
            </Link>

            <Link href="/documents/upload">
              <Button type="primary" size="large" icon={<PlusOutlined />}>
                上传文档
              </Button>
            </Link>
            <Link href="/documents/graph">
              <Button type="primary" size="large" icon={<ApartmentOutlined />}>
                知识图谱
              </Button>
            </Link>
          </Space>
        </div>
        <List
          className={styles.list}
          itemLayout="horizontal"
          dataSource={documents}
          loading={loading}
          renderItem={(item) => (
            <List.Item className={styles.listItem}>
              <List.Item.Meta
                avatar={<FileTypeIcon fileType={item.fileType} className={styles.fileIcon} />}
                title={
                  <div className={styles.itemTitle}>
                    <Link href={`/documents/${item.id}`} className={styles.documentLink}>
                      {item.title}
                    </Link>
                  </div>
                }
                description={
                  <div className={styles.itemDescription}>
                    <Space direction="vertical" size="small">
                      <span className={styles.updateTime}>
                        更新时间：{item.updatedAt.toLocaleString()}
                      </span>
                      <Space wrap>
                        {item.tags?.split(',').filter(tag => tag).map((tag) => (
                          <Tag key={tag} color="blue" className={styles.tag}>{tag}</Tag>
                        ))}
                      </Space>
                    </Space>
                  </div>
                }
              />
              <Space size="middle" className={styles.actions}>
                <Link href={`/documents/${item.id}`}>
                  <Button type="link">查看</Button>
                </Link>
                <Link href={`/documents/${item.id}/edit`}>
                  <Button type="link">编辑</Button>
                </Link>

              </Space>
            </List.Item>
          )}
        />
        <div className={styles.pagination}>
          <Pagination
            current={currentPage}
            pageSize={pageSize}
            total={total}
            onChange={handlePageChange}
            showSizeChanger
            showTotal={(total) => `共 ${total} 条`}
          />
        </div>
      </Card>
    </div>
  );
} 