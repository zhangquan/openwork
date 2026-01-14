export interface NodeObject {
  id: string;
  label?: string;
  type?: string;
  entity_type?: string;
  x: number;
  y: number;
  z?: number;
  color?: string;
  [key: string]: any;
}

export interface LinkObject {
  source: string | NodeObject;
  target: string | NodeObject;
  type?: string;
  [key: string]: any;
}

export interface GraphData {
  nodes: NodeObject[];
  links: LinkObject[];
}

export interface DocumentData {
  id: number;
  title: string;
  content: string | null;
  content_summary: string | null;
  tags: string;
  fileType: string;
  filePath: string | null;
  fileName: string | null;
  fileSize: number | null;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ChunkAndDoc {
  status: 'success' | 'failed';
  data: DocumentData | null;
}

export const ENTITY_COLORS = {
  person: '#FF6B6B',
  organization: '#4ECDC4',
  location: '#45B7D1',
  event: '#96CEB4',
  product: '#FFEEAD',
  concept: '#D4A5A5',
  time: '#9FA4C4',
  default: '#1f77b4'
} as const; 