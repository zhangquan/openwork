import { FileTextOutlined, FileMarkdownOutlined, FileExcelOutlined, FileWordOutlined, FilePdfOutlined, FileImageOutlined, FileUnknownOutlined } from '@ant-design/icons';

interface FileTypeIconProps {
  fileType: string | null | undefined;
}

export default function FileTypeIcon({ fileType }: FileTypeIconProps) {
  if (!fileType) return <FileUnknownOutlined />;
  
  switch (fileType.toLowerCase()) {
    case 'markdown':
    case 'md':
      return <FileMarkdownOutlined />;
    case 'excel':
    case 'xlsx':
    case 'xls':
    case 'csv':
      return <FileExcelOutlined />;
    case 'word':
    case 'doc':
    case 'docx':
      return <FileWordOutlined />;
    case 'pdf':
      return <FilePdfOutlined />;
    case 'image':
    case 'png':
    case 'jpg':
    case 'jpeg':
    case 'gif':
    case 'svg':
      return <FileImageOutlined />;
    case 'richtext':
    case 'text':
    case 'txt':
      return <FileTextOutlined />;
    default:
      return <FileUnknownOutlined />;
  }
} 