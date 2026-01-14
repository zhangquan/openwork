'use client'
import { useState, useEffect } from 'react';
import { Modal, Tree, Button, Space, Spin } from 'antd';
import { FolderOutlined, HomeOutlined, LoadingOutlined } from '@ant-design/icons';
import useDocumentsStore, { Document } from '@/store/documents';
import type { DataNode } from 'antd/es/tree';
import { API_CONFIG } from '@/config/api';

interface FolderSelectModalProps {
  open: boolean;
  onCancel: () => void;
  onSelect: (folderId: string | null) => void;
  currentFolderId: string | null;
  excludeDocumentId?: string | null;
  title?: string;
}

interface TreeNode {
  key: string;
  title: string;
  children?: TreeNode[];
  isLeaf?: boolean;
}

export default function FolderSelectModal({
  open,
  onCancel,
  onSelect,
  currentFolderId,
  excludeDocumentId,
  title = '选择目标文件夹'
}: FolderSelectModalProps) {
  const [treeData, setTreeData] = useState<TreeNode[]>([
    { key: 'root', title: '根目录', children: [] }
  ]);
  const [expandedKeys, setExpandedKeys] = useState<string[]>(['root']);
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadedKeys, setLoadedKeys] = useState<string[]>(['root']);
  const [loadingKeys, setLoadingKeys] = useState<string[]>([]);

  // 不再从store获取documents，而是使用本地状态
  const { loading: storeLoading } = useDocumentsStore();

  // 直接从API获取文件夹，不使用store
  const fetchFolders = async (parentId: string | null = null): Promise<Document[]> => {
    try {
      const response = await fetch(
        `${API_CONFIG.BASE_URL}/api/documents?page=1&size=100${parentId ? `&parentId=${parentId}` : ''}&excludeFolders=false`
      );
      const data = await response.json();
      
      if (data.success) {
        return data.data.data.map((doc: any) => ({
          ...doc,
          createdAt: new Date(doc.createdAt),
          updatedAt: new Date(doc.updatedAt),
          isFolder: doc.fileType === 'folder'
        }));
      }
      return [];
    } catch (error) {
      console.error('Failed to fetch folders:', error);
      return [];
    }
  };

  // Load root folders on initial render
  useEffect(() => {
    if (open) {
      loadRootFolders();
      // Set the current folder as selected by default
      setSelectedKeys(currentFolderId ? [currentFolderId] : ['root']);
    }
  }, [open]);

  const loadRootFolders = async () => {
    setLoading(true);
    try {
      // 直接获取根文件夹
      const folders = await fetchFolders(null);
      
      // Filter for root-level folders (parentId is null)
      const rootFolders = folders.filter(doc => 
        doc.isFolder && 
        doc.id !== excludeDocumentId && 
        doc.parentId === null
      );
      
      setTreeData([
        {
          key: 'root',
          title: '根目录',
          children: rootFolders.map(folder => ({
            key: folder.id,
            title: folder.title,
            isLeaf: false
          }))
        }
      ]);
    } catch (error) {
      console.error('Failed to load folders:', error);
    } finally {
      setLoading(false);
    }
  };

  const onLoadData = async (node: any): Promise<void> => {
    return new Promise<void>(async (resolve) => {
      if (node.key === 'root' || loadedKeys.includes(node.key)) {
        resolve();
        return;
      }

      // Set loading state for this specific node
      setLoadingKeys(prev => [...prev, node.key]);
      
      try {
        // 直接获取子文件夹
        const folders = await fetchFolders(node.key);
        
        // Filter for folders that have this node as parent
        const childFolders = folders.filter(doc => 
          doc.isFolder && 
          doc.id !== excludeDocumentId && 
          doc.parentId === node.key
        );
        
        // Update the tree data with the loaded children
        const updateTreeData = (list: TreeNode[], key: string, children: TreeNode[]): TreeNode[] => {
          return list.map(node => {
            if (node.key === key) {
              return { ...node, children };
            }
            if (node.children) {
              return { ...node, children: updateTreeData(node.children, key, children) };
            }
            return node;
          });
        };

        const newChildren = childFolders.map(folder => ({
          key: folder.id,
          title: folder.title,
          isLeaf: false
        }));

        setTreeData(prev => updateTreeData(prev, node.key, newChildren));
        setLoadedKeys(prev => [...prev, node.key]);
        
        // Auto-expand the node after loading its children
        setExpandedKeys(prev => [...prev, node.key]);
      } catch (error) {
        console.error('Failed to load subfolders:', error);
      } finally {
        // Remove loading state for this node
        setLoadingKeys(prev => prev.filter(key => key !== node.key));
        resolve();
      }
    });
  };

  const handleSelect = (selectedKeys: React.Key[], info: any) => {
    setSelectedKeys(selectedKeys as string[]);
  };

  const handleConfirm = () => {
    const selectedKey = selectedKeys[0];
    onSelect(selectedKey === 'root' ? null : selectedKey);
  };

  // Convert TreeNode array to DataNode array for Ant Design Tree
  const convertToDataNodes = (nodes: TreeNode[]): DataNode[] => {
    return nodes.map(node => {
      const isLoading = loadingKeys.includes(node.key);
      return {
        key: node.key,
        title: (
          <Space>
            {node.title}
            {isLoading && <LoadingOutlined spin />}
          </Space>
        ),
        isLeaf: node.isLeaf,
        children: node.children ? convertToDataNodes(node.children) : undefined
      };
    });
  };

  return (
    <Modal
      title={title}
      open={open}
      onCancel={onCancel}
      footer={[
        <Button key="cancel" onClick={onCancel}>
          取消
        </Button>,
        <Button key="submit" type="primary" onClick={handleConfirm}>
          确认
        </Button>
      ]}
      width={500}
    >
      <Spin spinning={loading || storeLoading}>
        <Tree
          showIcon
          expandedKeys={expandedKeys}
          onExpand={(keys) => setExpandedKeys(keys as string[])}
          selectedKeys={selectedKeys}
          onSelect={handleSelect}
          loadData={onLoadData}
          treeData={convertToDataNodes(treeData)}
          icon={({ data }: any) => {
            if (data.key === 'root') {
              return <HomeOutlined />;
            }
            return <FolderOutlined />;
          }}
        />
      </Spin>
    </Modal>
  );
} 