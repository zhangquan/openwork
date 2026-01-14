import { Breadcrumb } from 'antd';
import { Link } from 'react-router-dom';
import { useEffect } from 'react';
import useDocumentsStore from '@/store/documents';
import styles from './DocumentBreadcrumb.module.css';

interface DocumentBreadcrumbProps {
  folderId: string | null;
  currentTitle?: string;
}

export default function DocumentBreadcrumb({ folderId, currentTitle }: DocumentBreadcrumbProps) {
  const { documentPath, getDocumentPath } = useDocumentsStore();

  useEffect(() => {
    if (folderId) {
      getDocumentPath(folderId);
    }
  }, [folderId, getDocumentPath]);

  // If we're at the root level or there's no path, just show "全部文档" once
  if (!folderId || documentPath.length === 0) {
    return (
      <div className={styles.breadcrumbContainer}>
        <Breadcrumb>
          <Breadcrumb.Item>全部文档</Breadcrumb.Item>
        </Breadcrumb>
      </div>
    );
  }

  // Check if the first item in documentPath is already the root item
  const isRootInPath = documentPath.some(item => item.title === '全部文档');

  return (
    <div className={styles.breadcrumbContainer}>
      <Breadcrumb>
        {!isRootInPath && (
          <Breadcrumb.Item>
            <Link to="/documents">全部文档</Link>
          </Breadcrumb.Item>
        )}
        
        {documentPath.map((item, index) => (
          <Breadcrumb.Item key={item.id}>
            {index === documentPath.length - 1 ? (
              currentTitle || item.title
            ) : (
              <Link to={`/documents/folder/${item.id}`}>{item.title}</Link>
            )}
          </Breadcrumb.Item>
        ))}
      </Breadcrumb>
    </div>
  );
}