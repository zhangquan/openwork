'use client';

import { use, useEffect, useState, useRef } from 'react';
import { Button, message, Space, Tag, Typography, App, Input, Switch, Dropdown } from 'antd';
import { EditOutlined, DeleteOutlined, CloudUploadOutlined, CloudDownloadOutlined, EyeOutlined, MoreOutlined } from '@ant-design/icons';
import { useParams, useRouter } from 'next/navigation';

import styles from './page.module.css';
import { deleteDocument, getDocument, downloadDocument, reembedDocument, deleteEmbedding } from '@/app/actions/documents';
import DownloadButton from '@/app/components/DownloadButton';

import FileTypeIcon from '@/app/components/FileTypeIcon';
import DocumentEditor from '@/app/components/DocumentEditor';
import { updateDocument } from '@/app/actions/documents';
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



interface DocumentData {
    id: number;
    title: string;
    content: string | null;
    summary: string | null;
    filePath: string | null;
    fileName: string | null;
    fileSize: number | null;
    fileType: string | null;
    createdAt: Date;
    updatedAt: Date;
    isDeleted: boolean;
    tags: string | null;
    hashId: string;
    processingStatus: string;
    contentSummary: string | null;
    contentLength: number | null;
    chunksCount: number | null;
    processingError: string | null;
    processingMeta: string | null;
    embeddingCreatedAt: Date | null;
    embeddingUpdatedAt: Date | null;
}



export default function DocumentDetail() {
    const { message, modal } = App.useApp()
    const params = useParams()
    const [document, setDocument] = useState<DocumentData | null>(null);
    const [isReembedding, setIsReembedding] = useState(false);
    const [isEditMode, setIsEditMode] = useState(true);
    const [isEditingTitle, setIsEditingTitle] = useState(false);
    const [editingTitle, setEditingTitle] = useState('');
    const [isMarkdownMode, setIsMarkdownMode] = useState(false);
    const [embeddingStatus, setEmbeddingStatus] = useState<DocProcessingStatus>(DocProcessingStatus.NONE);
    const router = useRouter();

    useEffect(() => {
        let intervalId: NodeJS.Timeout;
        const fetchDocument = async () => {
            try {
                const data = await getDocument(params.id as string);
                if (data.success && data.data) {
                    const doc = {
                        ...data.data,
                        createdAt: new Date(data.data.createdAt),
                        updatedAt: new Date(data.data.updatedAt)
                    } as DocumentData;
                    setDocument(doc);
                    // Set initial editor mode based on document type
                    setIsEditMode(true);
                    setIsMarkdownMode(doc.fileType === 'markdown');
                    setEmbeddingStatus(doc.processingStatus as DocProcessingStatus);

                    console.log('doc.processingStatus', doc.processingStatus)
                    if (doc.processingStatus === DocProcessingStatus.PROCESSING) {
                        intervalId = setInterval(async () => {
                            const statusData = await getEmbeddingStatus(params.id as string);
                            if (statusData.success && statusData.data) {
                                const newStatus = statusData.data.status;
                                if (newStatus !== embeddingStatus) {
                                    setEmbeddingStatus(newStatus);
                                    if (newStatus === DocProcessingStatus.PROCESSED || newStatus === DocProcessingStatus.FAILED) {
                                        clearInterval(intervalId);
                                    }
                                }
                            }
                        }, 5000);
                    }
                }
            } catch (error) {
                message.error('获取文档失败');
            }
        };

        fetchDocument();

        return () => {
            if (intervalId) {
                clearInterval(intervalId);
            }
        };
    }, [params.id, embeddingStatus]);

    const handleDelete = async () => {
        modal.confirm({
            title: '确认删除',
            content: '确定要删除这个文档吗？',
            okText: '确定',
            cancelText: '取消',
            onOk: async () => {
                try {
                    const data = await deleteDocument(params.id as string);
                    if (data.success) {
                        message.success('删除成功');
                        router.push('/documents');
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
            const data = await reembedDocument(params.id as string);
            if (data.success) {
                message.success('文档重新嵌入已开始，这可能需要几分钟时间');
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
            const data = await deleteEmbedding(params.id as string);
            if (data.success) {
                message.success('嵌入删除成功');
                setEmbeddingStatus(DocProcessingStatus.NONE);
            } else {
                message.error(data.error || '删除嵌入失败');
            }
        } catch (error) {
            message.error('删除嵌入失败');
        }
    };

    const handleUpdateDocument = async (values: any) => {
        try {
            const data = await updateDocument(params.id as string, {
                ...values,
                title: document?.title, // Keep the current title
                fileType: isMarkdownMode ? 'markdown' : 'richtext'
            });
            if (data.success) {
                message.success('文档更新成功');
                // 刷新文档数据
                const updatedDoc = await getDocument(params.id as string);
                if (updatedDoc.success && updatedDoc.data) {
                    setDocument(updatedDoc.data as DocumentData);
                }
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
            const data = await updateDocument(params.id as string, { title: editingTitle });
            if (data.success) {
                message.success('标题更新成功');
                setDocument(prev => prev ? { ...prev, title: editingTitle } : null);
                setIsEditingTitle(false);
            } else {
                message.error(data.error || '更新失败');
            }
        } catch (error) {
            message.error('更新失败');
        }
    };

    const renderContent = () => {
        if (!document) return null;

        // 如果是文件类型的文档，显示文件预览
        if (document.fileType && document.fileType !== DOCUMENT_TYPES.TXT&&document.fileType !== DOCUMENT_TYPES.MARKDOWN&&document.fileType !== DOCUMENT_TYPES.RICHTEXT) {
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
                    {params.id && (
                        <div className={styles.downloadButton}>
                            <DownloadButton documentId={params.id.toString()} />
                        </div>
                    )}
                </div>
            );
        }

        // 非文件类型的文档，根据模式显示编辑器或预览
        if (isEditMode) {
            return (
                <DocumentEditor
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
                />
            );
        } else {
            return (
                <div className={styles.content}>
                    <Paragraph style={{ margin: 0 }}>
                        {document.content}
                    </Paragraph>
                </div>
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
            <div className={styles.topBar}>
                <Space size="middle">
                    <FileTypeIcon fileType={document.fileType} className={styles.headerIcon} />
                    {(!document.fileType || document.fileType === DOCUMENT_TYPES.TXT || document.fileType === DOCUMENT_TYPES.MARKDOWN || document.fileType === DOCUMENT_TYPES.RICHTEXT) && (
                        <>
                            <Button
                                type="text"
                                icon={isEditMode ? <EyeOutlined /> : <EditOutlined />}
                                onClick={() => setIsEditMode(!isEditMode)}
                            >
                                {isEditMode ? '预览' : '编辑'}
                            </Button>
                            {isEditMode && (
                                <Switch
                                    checked={isMarkdownMode}
                                    onChange={setIsMarkdownMode}
                                    checkedChildren="Markdown"
                                    unCheckedChildren="Rich Text"
                                    style={{ width: 100, marginRight: 8 }}
                                />
                            )}
                        </>
                    )}
                </Space>
                <Space>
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

            <div className={styles.mainContent}>
                <div className={styles.titleSection}>
                    <div className={styles.titleWrapper}>
                        <div>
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
                                    level={3} 
                                    style={{ margin: 0, cursor: 'pointer' }}
                                    onClick={() => {
                                        setEditingTitle(document.title);
                                        setIsEditingTitle(true);
                                    }}
                                    className={styles.titleText}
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

                <div className={styles.documentContent}>
                    {renderContent()}
                </div>
            </div>
        </div>
    );
}

const getEmbeddingStatus = async (id: string) => {
    const data = await getDocument(id);
    if (data.success && data.data) {
        return {
            success: true,
            data: {
                status: data.data.processingStatus as DocProcessingStatus
            }
        };
    }
    return {
        success: false,
        data: null
    };
}; 