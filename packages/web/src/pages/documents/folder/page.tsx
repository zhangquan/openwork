import { useParams } from 'react-router-dom';
import DocumentList from '../components/DocumentListPage';

export default function FolderPage() {
  const params = useParams();
  const folderId = params.id || null;

  return (
    <DocumentList folderId={folderId} />
  );
} 