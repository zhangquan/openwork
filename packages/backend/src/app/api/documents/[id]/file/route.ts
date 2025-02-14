import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import path from 'path';
import fs from 'fs';
import { StorageConfig } from '@/config/storage';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const document = await prisma.document.findUnique({
      where: { 
        id: parseInt(params.id),
        isDeleted: false
      }
    });
    
    if (!document) {
      return NextResponse.json(
        { error: '文档不存在' },
        { status: 404 }
      );
    }

    if (!document.filePath) {
      return NextResponse.json(
        { error: '文档没有关联文件' },
        { status: 404 }
      );
    }

    const fullPath = path.join(process.cwd(), document.filePath);
    if (!fs.existsSync(fullPath)) {
      return NextResponse.json(
        { error: '文件不存在' },
        { status: 404 }
      );
    }

    const stats = fs.statSync(fullPath);
    const fileStream = fs.createReadStream(fullPath);

    // Get content type from config
    const contentType = document.fileType 
      ? StorageConfig.MIME_TYPE_MAP[document.fileType as keyof typeof StorageConfig.MIME_TYPE_MAP] || 'application/octet-stream'
      : 'application/octet-stream';

    return new NextResponse(fileStream as any, {
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': `attachment; filename="${encodeURIComponent(document.fileName || document.title)}"`,
        'Content-Length': stats.size.toString(),
        'Accept-Ranges': 'bytes',
        'Cache-Control': 'public, max-age=3600'
      },
    });
  } catch (error) {
    console.error('File fetch error:', error);
    return NextResponse.json(
      { error: '获取文件失败' },
      { status: 500 }
    );
  }
} 