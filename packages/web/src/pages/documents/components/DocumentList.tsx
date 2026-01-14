import { Button, List, Space, Tag, Pagination, App, Popconfirm } from 'antd';
import { EditOutlined, DeleteOutlined, FolderOutlined, SwapOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import FileTypeIcon from '../components/FileTypeIcon';
import styles from './DocumentList.module.css';
import { Document } from '@/store/documents';

interface DocumentListProps {
  documents: Document[];
  loading: boolean;
  currentPage: number;
  pageSize: number;
  total: number;
  folderId: string | null;
  onPageChange: (page: number, size?: number) => void;
  onFolderClick: (docId: string) => void;
  onDeleteDocument: (docId: string) => void;
  onMoveDocument?: (docId: string) => void;
  showAction: boolean;
  isSearchMode?: boolean;
}

export default function DocumentList({
  documents,
  loading,
  currentPage,
  pageSize,
  total,
  folderId,
  onPageChange,
  onFolderClick,
  onDeleteDocument,
  onMoveDocument,
  showAction = false,
  isSearchMode = false,
}: DocumentListProps) {
  return (
    <div className={styles.listContainer}>
      <List
        className={styles.list}
        itemLayout="horizontal"
        loading={loading}
        dataSource={documents}
        renderItem={(item) => (
          <List.Item>
            {showAction && (
              <div className={styles.actionContainer}>
                <Space>
                  {onMoveDocument && (
                    <Button 
                      key="move" 
                      type="text" 
                      icon={<SwapOutlined />} 
                      onClick={() => onMoveDocument(item.id)}
                    >
                      移动
                    </Button>
                  )}
                  <Popconfirm
                    key="delete"
                    title="确定要删除吗？"
                    onConfirm={() => onDeleteDocument(item.id)}
                  >
                    <Button type="text" danger icon={<DeleteOutlined />}>删除</Button>
                  </Popconfirm>
                </Space>
              </div>
            )}
            <List.Item.Meta
              avatar={item.isFolder ? <FolderOutlined /> : <FileTypeIcon fileType={item.fileType} />}
              title={
                <div>
                  {item.isFolder ? (
                    <Link to={`/documents/folder/${item.id}${folderId ? `?parentId=${folderId}` : ''}`}>
                      {item.title}
                    </Link>
                  ) : (
                    <Link to={`/documents/file/${item.id}${folderId ? `?parentId=${folderId}` : ''}`}>
                      {item.title}
                    </Link>
                  )}
                 
                </div>
              }
              description={
                !item.isFolder && (
                  <div>
                    {item.summary ? <div className={styles.summary}>{item.summary.slice(0, 100)}</div> : ''}
                    <Space direction="horizontal" size="small" className={styles.metaInfo}>
                      
                      {item.score && (
                        <>
                          <span>
                            嵌入时间：{item.embeddingUpdatedAt}
                          </span>
                          <span>
                            嵌入模型：{item.embedderId}
                          </span>
                          <span>
                            相关度：{item.score?.toFixed(2)}
                          </span>
                        </>
                      )}

                      {
                        !item.score && (
                          <>
                            <span>
                              更新时间：{item.updatedAt.toLocaleString()}
                            </span>
                          </>
                        )
                      }
                    
                      <Space wrap>
                        {item.tags?.split(',').filter(tag => tag).map((tag) => (
                          <Tag key={tag} color="blue">{tag}</Tag>
                        ))}
                      </Space>
                    </Space>
                  </div>
                )
              }
            />
          </List.Item>
        )}
      />
      {!isSearchMode && (
        <div className={styles.pagination}>
          <Pagination
            current={currentPage}
            pageSize={pageSize}
            total={total}
            onChange={onPageChange}
          />
        </div>
      )}
    </div>
  );
} 