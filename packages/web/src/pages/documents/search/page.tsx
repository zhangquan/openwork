'use client'
import { useState, useEffect } from 'react';
import { Input, List, Card, Space, Tag, Empty, Spin, Typography, App, Button } from 'antd';
import { SearchOutlined, ArrowLeftOutlined } from '@ant-design/icons';
import { useNavigate, useLocation } from 'react-router-dom';
import { API_CONFIG } from '@/config/api';
import styles from './search.module.css';
import { ROUTES } from '@/app/constants/routes';

const { Title, Text } = Typography;

interface SearchResult {
  id: number;
  title: string;
  content: string;
  fileType?: string;
  tags?: string;
  score: number;
  createdAt: string;
  updatedAt: string;
  embedder_id: string;
  meta_data: {
    id: string;
  };
}

// FileTypeIcon component to replace the imported one
const FileTypeIcon = ({ fileType, className }: { fileType?: string, className?: string }) => {
  // Simple implementation - you can expand this based on your needs
  return (
    <div className={className}>
      {fileType || 'doc'}
    </div>
  );
};

// PageLayout component to replace the imported one
const PageLayout = ({ header, children }: { header: React.ReactNode, children: React.ReactNode }) => {
  return (
    <div className={styles.pageLayout}>
      <div className={styles.pageHeader}>{header}</div>
      <div className={styles.pageContent}>{children}</div>
    </div>
  );
};

// Function to search documents
const searchDocuments = async (query: string) => {
  try {
    const response = await fetch(`${API_CONFIG.BASE_URL}/api/documents/search?q=${encodeURIComponent(query)}`);
    return await response.json();
  } catch (error) {
    return { success: false, error: '搜索文档失败' };
  }
};

export default function SearchPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const query = searchParams.get('q') || '';
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const { message } = App.useApp();

  const handleSearch = async (value: string) => {
    if (!value.trim()) {
      setSearchResults([]);
      return;
    }

    setLoading(true);
    try {
      const response = await searchDocuments(value);
      if (response.success && response.data) {
        setSearchResults(response.data);
      } else {
        message.error('搜索失败');
      }
    } catch (error) {
      console.error('Search failed:', error);
      message.error('搜索失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (query) {
      handleSearch(query);
    }
  }, [query]);

  const renderHeader = () => (
    <div className={styles.headerContent}>
      <Space direction="vertical" size="large" style={{ width: '100%' }}>
        <Button 
          type="link" 
          icon={<ArrowLeftOutlined />}
          onClick={() => navigate(ROUTES.DOCUMENTS.ROOT)}
          className={styles.backButton}
        >
          返回文档列表
        </Button>
       
      </Space>
      <div className={styles.searchContainer}>
          <Title level={2} className={styles.searchTitle}>文档搜索</Title>
          <Input.Search
            className={styles.searchInput}
            placeholder="输入关键词搜索文档..."
            defaultValue={query}
            size="large"
            enterButton={
              <Button type="primary" icon={<SearchOutlined />}>
                搜索
              </Button>
            }
            onSearch={(value) => {
              if (value.trim()) {
                navigate(`${ROUTES.DOCUMENTS.SEARCH}?q=${encodeURIComponent(value)}`);
              }
            }}
          />
        </div>
    </div>
  );

  return (
    <PageLayout header={renderHeader()}>
      
      <div className={styles.searchContent}>
        <Card bordered={false} className={styles.resultCard}>
          {loading ? (
            <div className={`${styles.loadingContainer} ${styles.fadeIn}`}>
              <Spin size="large" />
              <Text className={styles.loadingText}>搜索中...</Text>
            </div>
          ) : searchResults.length > 0 ? (
            <div className={styles.fadeIn}>
              <div className={styles.searchResultHeader}>
                <Title level={4}>搜索结果: "{query}"</Title>
                <Text type="secondary" className={styles.resultCount}>
                  找到 {searchResults.length} 个结果
                </Text>
              </div>
              <List
                className={styles.resultList}
                dataSource={searchResults}
                renderItem={(item) => (
                  <List.Item className={`${styles.resultItem} ${styles.fadeInUp}`}>
                    <List.Item.Meta
                      avatar={<FileTypeIcon fileType={item.fileType} className={styles.fileIcon} />}
                      title={
                        <a 
                          href={`${ROUTES.DOCUMENTS.FILE}/${item.id}`} 
                          onClick={(e) => {
                            e.preventDefault();
                            navigate(`${ROUTES.DOCUMENTS.FILE}/${item.id}`);
                          }}
                          className={styles.resultTitle}
                        >
                          {item.title}
                        </a>
                      }
                      description={
                        <Space direction="vertical" size="small" className={styles.resultDescription}>
                          <Text className={styles.contentPreview}>{item.content}</Text>
                          <Space split={<Text type="secondary">|</Text>} className={styles.metaInfo}>
                            <Text type="secondary">
                              相关度: <Text strong>{(item.score * 100).toFixed(1)}%</Text>
                            </Text>
                            <Text type="secondary">
                              嵌入模型: <Text code>{item.embedder_id}</Text>
                            </Text>
                            <Text type="secondary">
                              更新时间: {new Date(item.updatedAt).toLocaleString()}
                            </Text>
                          </Space>
                          {item.tags && (
                            <Space wrap className={styles.tagContainer}>
                              {item.tags.split(',').filter(tag => tag).map((tag) => (
                                <Tag key={tag} color="blue" className={styles.tag}>{tag}</Tag>
                              ))}
                            </Space>
                          )}
                        </Space>
                      }
                    />
                  </List.Item>
                )}
              />
            </div>
          ) : (
            <div className={`${styles.emptyContainer} ${styles.fadeIn}`}>
              <Empty 
                description={
                  <Text type="secondary" className={styles.emptyText}>
                    {query ? "未找到相关文档" : "请输入搜索关键词"}
                  </Text>
                }
              />
            </div>
          )}
        </Card>
      </div>
    </PageLayout>
  );
} 