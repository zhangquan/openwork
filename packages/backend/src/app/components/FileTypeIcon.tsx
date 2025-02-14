import { FileOutlined, FilePdfOutlined, FileWordOutlined, FileTextOutlined, FileUnknownOutlined } from '@ant-design/icons';
import { Tooltip } from 'antd';

interface FileTypeIconProps {
  fileType: string | null | undefined;
  className?: string;
}

export default function FileTypeIcon({ fileType, className }: FileTypeIconProps) {
  const getIcon = () => {
    if (!fileType) return <FileUnknownOutlined className={className} />;
    
    switch (fileType.toLowerCase()) {
      case 'pdf':
        return <FilePdfOutlined className={className} />;
      case 'doc':
      case 'docx':
        return <FileWordOutlined className={className} />;
      case 'txt':
        return <FileTextOutlined className={className} />;
      default:
        return <FileOutlined className={className} />;
    }
  };

  return (
    <Tooltip title={fileType || 'Unknown'}>
      {getIcon()}
    </Tooltip>
  );
} 