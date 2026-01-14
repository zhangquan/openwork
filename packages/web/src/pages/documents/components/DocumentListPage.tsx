'use client'
import { Button, Space, App, Card, Modal, Form, Input, Typography } from 'antd';
import { useEffect, useState } from 'react';
import { PlusOutlined, FileOutlined, FolderOutlined, LeftOutlined, EditOutlined, SearchOutlined } from '@ant-design/icons';
import { useNavigate, useLocation } from 'react-router-dom';
import styles from './DocumentListPage.module.css';
import DocumentList from './DocumentList';
import DocumentBreadcrumb from './DocumentBreadcrumb';
import FolderSelectModal from './FolderSelectModal';
import PageLayout from '@/app/components/PageLayout';
import { ROUTES, buildQueryString } from '@/app/constants/routes';
import useDocumentsStore, { Document, DocumentPathItem } from '@/store/documents';

const { Title } = Typography;

interface DocumentPageProps {
  folderId: string | null;
  filter?: {
    excludeFolders?: boolean;
  };
  title?: string;
}

export default function DocumentListPage({ folderId, filter, title }: DocumentPageProps) {
  const { message } = App.useApp();
  const [isCreateFolderModalOpen, setIsCreateFolderModalOpen] = useState(false);
  const [isMoveModalOpen, setIsMoveModalOpen] = useState(false);
  const [documentToMove, setDocumentToMove] = useState<string | null>(null);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [editingTitle, setEditingTitle] = useState('');
  const [creatingDocument, setCreatingDocument] = useState(false);
  const [form] = Form.useForm();
  const navigate = useNavigate();
  const location = useLocation();

  // Use document store
  const { 
    documents, 
    currentFolder, 
    documentPath, 
    loading, 
    total, 
    currentPage, 
    pageSize,
    getDocuments, 
    getDocument, 
    createDocument, 
    updateDocument, 
    deleteDocument, 
    createFolder, 
    getDocumentPath,
    moveDocument,
    setCurrentFolder,
    setPagination
  } = useDocumentsStore();

  const fetchDocumentPath = async (id: string) => {
    try {
      const response = await getDocumentPath(id);
      if (!response.success) {
        message.error('获取文档路径失败');
      }
    } catch (error) {
      console.error('Failed to fetch document path:', error);
      message.error('获取文档路径失败');
    }
  };

  const fetchCurrentFolder = async (id: string) => {
    try {
      const response = await getDocument(id);
      if (response.success && response.data) {
        setCurrentFolder(response.data);
        setEditingTitle(response.data.title);
      }
    } catch (error) {
      console.error('Failed to fetch folder:', error);
    }
  };

  const fetchContents = async (page = currentPage, size = pageSize, parentId: string | null = folderId) => {
    await getDocuments(page, size, parentId, filter);
  };

  const handlePageChange = (page: number, size?: number) => {
    setPagination(page, size || pageSize, total);
    fetchContents(page, size || pageSize);
  };

  const handleFolderClick = (docId: string) => {
    navigate(`${ROUTES.DOCUMENTS.FOLDER}${buildQueryString({ folderId: docId })}`);
  };

  const handleBack = () => {
    if (documentPath.length > 1) {
      const parentFolder = documentPath[documentPath.length - 2];
      navigate(`${ROUTES.DOCUMENTS.FOLDER}${buildQueryString({ folderId: parentFolder.id })}`);
    } else {
      navigate(ROUTES.DOCUMENTS.ROOT);
    }
  };

  const handleCreateFolder = async (values: { title: string }) => {
    try {
      const response = await createFolder(values.title, folderId ? folderId : null);

      if (response.success) {
        message.success('文件夹创建成功');
        setIsCreateFolderModalOpen(false);
        form.resetFields();
        fetchContents();
      } else {
        message.error('文件夹创建失败');
      }
    } catch (error) {
      message.error('文件夹创建失败');
    }
  };

  const handleDeleteDocument = async (docId: string) => {
    try {
      const response = await deleteDocument(docId);
        
      if (response.success) {
        message.success('删除成功');
        fetchContents();
      } else {
        message.error(response.error || '删除失败');
      }
    } catch (error) {
      message.error('删除失败');
    }
  };

  const handleMoveDocument = (docId: string) => {
    setDocumentToMove(docId);
    setIsMoveModalOpen(true);
  };

  const handleMoveConfirm = async (targetFolderId: string | null) => {
    if (!documentToMove) return;
    
    try {
      const response = await moveDocument(documentToMove, targetFolderId);
      
      if (response.success) {
        message.success('文档移动成功');
        setIsMoveModalOpen(false);
        setDocumentToMove(null);
        fetchContents();
      } else {
        message.error(response.error || '移动失败');
      }
    } catch (error) {
      message.error('移动失败');
    }
  };

  const handleTitleEdit = async () => {
    if (!editingTitle.trim() || !currentFolder) {
      message.error('标题不能为空');
      return;
    }
    try {
      const response = await updateDocument(currentFolder.id, {
        ...currentFolder,
        title: editingTitle,
        parentId: currentFolder.parentId
      });
      if (response.success) {
        message.success('标题更新成功');
        if (currentFolder) {
          setCurrentFolder({ ...currentFolder, title: editingTitle });
        }
        setIsEditingTitle(false);
        // Refresh the folder list to show the updated title
        fetchContents();
      } else {
        message.error(response.error || '更新失败');
      }
    } catch (error) {
      message.error('更新失败');
    }
  };

  useEffect(() => {
    fetchContents();
    if (folderId) {
      fetchCurrentFolder(folderId);
      fetchDocumentPath(folderId);
    } else {
      setCurrentFolder(null);
    }
  }, [folderId]);

  const renderHeader = () => (
    <div className={styles.headerContent}>
      <div className={styles.headerLeft}>
        <DocumentBreadcrumb 
          folderId={folderId}
          currentTitle={currentFolder?.title || title}
        />
      </div>
      <div className={styles.headerRight}>
        <Input.Search
          className={styles.searchInput}
          placeholder="搜索文档..."
          allowClear
          size="middle"
          enterButton={<SearchOutlined />}
          onSearch={(value) => {
            if (value.trim()) {
              navigate(`${ROUTES.DOCUMENTS.SEARCH}${buildQueryString({ q: value })}`);
            }
          }}
        />
        <Space size="middle">
          {!filter?.excludeFolders && (
            <Button
              type="text"
              icon={<FolderOutlined />}
              onClick={() => setIsCreateFolderModalOpen(true)}
            >
              新建文件夹
            </Button>
          )}
          <Button
            type="text"
            icon={<FileOutlined />}
            loading={creatingDocument}
            onClick={async () => {
              setCreatingDocument(true);
              try {
                const response = await createDocument({
                  title: '新文档',
                  content: '',
                  fileType: 'richtext',
                  parentId: folderId ? folderId : null
                });
                
                if (response.success && response.data) {
                  message.success('文档创建成功');
                  navigate(`/documents/file/${response.data.id}${folderId ? `?parentId=${folderId}` : ''}`);
                } else {
                  message.error(response.error || '文档创建失败');
                }
              } catch (error) {
                message.error('文档创建失败');
              } finally {
                setCreatingDocument(false);
              }
            }}
          >
            新建文档
          </Button>
        </Space>
      </div>
    </div>
  );

  return (
    <PageLayout
      header={renderHeader()}
     
      onBack={handleBack}
    >
      <Card>
        {currentFolder && (
          <div className={styles.folderHeader}>
            <div className={styles.folderTitle}>
              {isEditingTitle ? (
                <Space>
                  <Input
                    value={editingTitle}
                    onChange={(e) => setEditingTitle(e.target.value)}
                    onPressEnter={handleTitleEdit}
                  />
                  <Button type="primary" onClick={handleTitleEdit}>保存</Button>
                  <Button onClick={() => {
                    setIsEditingTitle(false);
                    setEditingTitle(currentFolder.title);
                  }}>取消</Button>
                </Space>
              ) : (
                <Space>
                  <FolderOutlined />
                  <Title level={4} style={{ margin: 0 }}>{currentFolder.title}</Title>
                  <Button
                    type="text"
                    icon={<EditOutlined />}
                    onClick={() => setIsEditingTitle(true)}
                  />
                </Space>
              )}
            </div>
          </div>
        )}
        
        <DocumentList
          documents={documents}
          loading={loading}
          currentPage={currentPage}
          pageSize={pageSize}
          total={total}
          folderId={folderId}
          onPageChange={handlePageChange}
          onFolderClick={handleFolderClick}
          onDeleteDocument={handleDeleteDocument}
          onMoveDocument={handleMoveDocument}
          showAction={true}
        />
      </Card>

      <Modal
        title="新建文件夹"
        open={isCreateFolderModalOpen}
        onCancel={() => setIsCreateFolderModalOpen(false)}
        footer={null}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleCreateFolder}
        >
          <Form.Item
            name="title"
            label="文件夹名称"
            rules={[{ required: true, message: '请输入文件夹名称' }]}
          >
            <Input placeholder="请输入文件夹名称" />
          </Form.Item>
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">
                创建
              </Button>
              <Button onClick={() => setIsCreateFolderModalOpen(false)}>
                取消
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      {/* Folder Selection Modal for Moving Documents */}
      <FolderSelectModal
        open={isMoveModalOpen}
        onCancel={() => {
          setIsMoveModalOpen(false);
          setDocumentToMove(null);
        }}
        onSelect={handleMoveConfirm}
        currentFolderId={folderId}
        excludeDocumentId={documentToMove}
        title="选择目标文件夹"
      />
    </PageLayout>
  );
} 