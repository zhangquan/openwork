'use client';

import { useEffect, useState, useRef } from 'react';
import { Button, message, Space, Tag, Typography, App, Input, Switch, Card } from 'antd';
import { EditOutlined, DeleteOutlined, CloudUploadOutlined, CloudDownloadOutlined, EyeOutlined, LeftOutlined } from '@ant-design/icons';
import { useLocation, useNavigate } from 'react-router-dom';

import styles from './File.module.css';
import useDocumentsStore, { Document } from '@/store/documents';
import DownloadButton from '../components/DownloadButton';
import DocumentBreadcrumb from '../components/DocumentBreadcrumb';
import { ROUTES, buildQueryString } from '@/pages/constants/routes';

import FileTypeIcon from '../components/FileTypeIcon';
import DocumentAiEditor from '../components/DocumentAiEditor';
import { DocProcessingStatus } from '@/types/doc';

const { Title, Paragraph } = Typography;

// Supported document types
const DOCUMENT_TYPES = {
    PDF: 'pdf',
    DOC: 'doc',
    DOCX: 'docx',
    TXT: 'txt',
    MARKDOWN: 'markdown',
    RICHTEXT: 'richtext'
} as const;

export default function DocumentDetail() {
    const { message, modal } = App.useApp();
    
    // Replace Next.js routing with react-router
    const location = useLocation();
    const navigate = useNavigate();
    const searchParams = new URLSearchParams(location.search);
    const documentId = location.pathname.split('/').pop() || '';
    
    // Use the document store
    const { 
        getDocument, 
        updateDocument, 
        deleteDocument, 
        getDocumentPath,
        documentPath,
        setDocumentPath,
        reembedDocument,
        deleteDocumentEmbedding,
    } = useDocumentsStore();
    
    const [document, setDocument] = useState<Document | null>(null);
    const [isReembedding, setIsReembedding] = useState(false);
    const [isEditMode, setIsEditMode] = useState(true);
    const [isEditingTitle, setIsEditingTitle] = useState(false);
    const [editingTitle, setEditingTitle] = useState('');
    const [isMarkdownMode, setIsMarkdownMode] = useState(false);
    const [embeddingStatus, setEmbeddingStatus] = useState<string>(DocProcessingStatus.NONE);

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

    const fetchDocument = async () => {
        try {
            const data = await getDocument(documentId);
            if (data.success && data.data) {
                const doc = data.data;
                setDocument(doc);
                // Set initial editor mode based on document type
                setIsEditMode(true);
                setIsMarkdownMode(doc.fileType === 'markdown');
                setEmbeddingStatus(doc.embeddingStatus || DocProcessingStatus.NONE);

                // Fetch document path
                await fetchDocumentPath(documentId);
            }
        } catch (error) {
            message.error('获取文档失败');
        }
    };

    useEffect(() => {
        if (documentId) {
            fetchDocument();
        }
    }, [documentId]);

    useEffect(() => {
        if (document && document.embeddingStatus) {
            setEmbeddingStatus(document.embeddingStatus);
        } else {
            setEmbeddingStatus(DocProcessingStatus.NONE);
        }
    }, [document]);

    const handleDelete = async () => {
        modal.confirm({
            title: '确认删除',
            content: '确定要删除这个文档吗？',
            okText: '确定',
            cancelText: '取消',
            onOk: async () => {
                try {
                    const data = await deleteDocument(documentId);
                    if (data.success) {
                        message.success('删除成功');
                        navigate('/documents');
                    } else {
                        message.error(data.error || '删除失败');
                    }
                } catch (error) {
                    message.error('删除失败');
                }
            }
        })
    }

    const handleReembed = async (): Promise<void> => {
        if (isReembedding) return;

        try {
            setIsReembedding(true);
            // Use reembedDocument from the store instead of direct API call
            const data = await reembedDocument(documentId);
            
            if (data.success) {
                message.success('文档重新嵌入已开始，这可能需要几分钟时间');
                // Refresh document to get updated embedding status
                fetchDocument();
            } else {
                message.error(data.error || '文档重新嵌入失败');
            }
        } catch (error) {
            message.error('文档重新嵌入失败');
        } finally {
            setIsReembedding(false);
        }
    };

    const handleDeleteEmbedding = async () => {
        try {
            // Use deleteDocumentEmbedding from the store instead of direct API call
            const data = await deleteDocumentEmbedding(documentId);
            
            if (data.success) {
                message.success('嵌入删除成功');
                setEmbeddingStatus(DocProcessingStatus.NONE);
                // Refresh document to get updated embedding status
                fetchDocument();
            } else {
                message.error(data.error || '删除嵌入失败');
            }
        } catch (error) {
            message.error('删除嵌入失败');
        }
    };

    const handleUpdateDocument = async (values: any) => {
        try {
            const data = await updateDocument(documentId, {
                ...values,
                title: document?.title, // Keep the current title
                fileType: isMarkdownMode ? 'markdown' : 'richtext'
            });
            if (data.success) {
                message.success('文档更新成功');
                // Refresh document data
                fetchDocument();
            } else {
                message.error(data.error || '更新失败');
            }
        } catch (error) {
            message.error('更新失败');
        }
    };

    const handleTitleEdit = async () => {
        if (!editingTitle.trim()) {
            message.error('标题不能为空');
            return;
        }
        try {
            const data = await updateDocument(documentId, { title: editingTitle });
            if (data.success) {
                message.success('标题更新成功');
                setDocument((prev: Document | null) => prev ? { ...prev, title: editingTitle } : null);
                setIsEditingTitle(false);
            } else {
                message.error(data.error || '更新失败');
            }
        } catch (error) {
            message.error('更新失败');
        }
    };

    const handleBack = () => {
        const parentId = searchParams.get('parentId');
        if (parentId) {
            navigate(`/documents/folder/${parentId}`);
        } else {
            navigate('/documents');
        }
    };

    const renderContent = () => {
        if (!document) return null;

        // 如果是文件类型的文档，显示文件预览
        if (document.fileType && document.fileType !== DOCUMENT_TYPES.TXT && document.fileType !== DOCUMENT_TYPES.MARKDOWN && document.fileType !== DOCUMENT_TYPES.RICHTEXT) {
            return (
                <div style={{
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    alignItems: 'center',
                    padding: '60px 0',
                    background: '#f8f9fa',
                    borderRadius: '12px',
                    margin: '20px 0'
                }}>
                    <div style={{
                        fontSize: '48px',
                        marginBottom: '16px',
                        color: '#1890ff'
                    }}>
                        <FileTypeIcon fileType={document.fileType} />
                    </div>
                    <div style={{
                        marginBottom: '24px',
                        textAlign: 'center'
                    }}>
                        <div style={{
                            fontSize: '16px',
                            color: '#666',
                            marginBottom: '8px'
                        }}>
                            {document.fileName}
                        </div>
                        <div style={{
                            fontSize: '14px',
                            color: '#999'
                        }}>
                            {document.fileSize ? `${(document.fileSize / 1024 / 1024).toFixed(2)} MB` : '未知大小'}
                        </div>
                    </div>
                    {documentId && (
                        <div className={styles.downloadButton}>
                            <DownloadButton documentId={documentId} />
                        </div>
                    )}
                </div>
            );
        }

        // 非文件类型的文档，根据模式显示编辑器或预览
        if (isEditMode) {
            return (
                <DocumentAiEditor
                    initialValues={{
                        content: document.content || '',
                        tags: document.tags || '',
                        fileType: document.fileType || 'richtext'
                    }}
                    onSubmit={handleUpdateDocument}
                    submitButtonText="保存"
                    title=""
                    onCancel={() => setIsEditMode(false)}
                    isMarkdownMode={isMarkdownMode}
                    editable={true}
                />
            );
        } else {
            return (
                <DocumentAiEditor
                    initialValues={{
                        content: document.content || '',
                        tags: document.tags || '',
                        fileType: document.fileType || 'richtext'
                    }}
                    onSubmit={handleUpdateDocument}
                    submitButtonText=""
                    title=""
                    onCancel={() => { }}
                    isMarkdownMode={isMarkdownMode}
                    editable={false}
                />
            );
        }
    };

    const moreActions = [
        {
            key: 'reembed',
            label: '重新嵌入',
            icon: <CloudUploadOutlined />,
            onClick: handleReembed,
            loading: isReembedding,
        },
        {
            key: 'deleteEmbedding',
            label: '删除嵌入',
            icon: <CloudDownloadOutlined />,
            onClick: handleDeleteEmbedding,
            disabled: !embeddingStatus || embeddingStatus === DocProcessingStatus.NONE || embeddingStatus === DocProcessingStatus.PROCESSING,
            danger: true,
        },
        {
            key: 'delete',
            label: '删除文档',
            icon: <DeleteOutlined />,
            onClick: handleDelete,
            danger: true,
        },
    ];

    if (!document) {
        return <div className={styles.container}>加载中...</div>;
    }

    return (
        <div className={styles.container}>
            <div className={styles.pageHeader}>
                <div className={styles.headerTop}>
                    <div className={styles.headerLeft}>
                        <DocumentBreadcrumb 
                            folderId={searchParams.get('parentId')}
                            currentTitle={document?.title}
                        />
                    </div>
                    <div className={styles.headerRight}>
                        <Space size="middle">
                            {(!document.fileType || document.fileType === DOCUMENT_TYPES.TXT || document.fileType === DOCUMENT_TYPES.MARKDOWN || document.fileType === DOCUMENT_TYPES.RICHTEXT) && (
                                <Button
                                    type="text"
                                    icon={isEditMode ? <EyeOutlined /> : <EditOutlined />}
                                    onClick={() => setIsEditMode(!isEditMode)}
                                >
                                    {isEditMode ? '预览' : '编辑'}
                                </Button>
                            )}
                            {moreActions.map((action: any) => (
                                <Button
                                    key={action.key}
                                    type="text"
                                    icon={action.icon}
                                    onClick={action.onClick}
                                    disabled={action.disabled}
                                    loading={action.loading}
                                    danger={action.danger}
                                >
                                    {action.label}
                                </Button>
                            ))}
                        </Space>
                    </div>
                </div>
            </div>
            <div className={styles.pageContent}>
            <Card className={styles.contentCard}>

                <div className={styles.headerContent}>
                    <div className={styles.titleSection}>
                        <div className={styles.titleWrapper}>
                            {isEditingTitle ? (
                                <Input
                                    size="large"
                                    value={editingTitle}
                                    onChange={e => setEditingTitle(e.target.value)}
                                    onPressEnter={handleTitleEdit}
                                    onBlur={handleTitleEdit}
                                    autoFocus
                                    className={styles.titleInput}
                                />
                            ) : (
                                <Title
                                    level={1}
                                    className={styles.title}
                                    onClick={() => {
                                        setEditingTitle(document.title);
                                        setIsEditingTitle(true);
                                    }}
                                >
                                    {document.title}
                                </Title>
                            )}
                        </div>
                        <div className={styles.documentMeta}>
                            <Space size={[16, 4]} wrap>
                                <span className={styles.metaItem}>
                                    创建时间：{document.createdAt.toLocaleString()}
                                </span>
                                <span className={styles.metaItem}>
                                    更新时间：{document.updatedAt.toLocaleString()}
                                </span>
                                <span className={styles.metaItem}>
                                    嵌入状态：
                                    <Tag color={
                                        embeddingStatus === DocProcessingStatus.PROCESSED ? 'success' :
                                        embeddingStatus === DocProcessingStatus.PROCESSING ? 'processing' :
                                        embeddingStatus === DocProcessingStatus.FAILED ? 'error' :
                                        embeddingStatus === DocProcessingStatus.NONE ? 'default' :
                                        'warning'
                                    }>
                                        {embeddingStatus}
                                    </Tag>
                                </span>
                            </Space>
                        </div>
                    </div>
                </div>
                <div className={styles.content}>
                    <div className={styles.documentContent}>
                        {renderContent()}
                    </div>
                </div>
            </Card>
            </div>
        </div>
    );
} 