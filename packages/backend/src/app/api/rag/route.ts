import { NextRequest, NextResponse } from 'next/server';
import { RAGFactory, RAGType } from '@/services/rag/factory';

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const ragService = RAGFactory.getInstance().getService();

        switch (body.action) {
            case 'switch':
                const type = body.type as RAGType;
                RAGFactory.getInstance().switchRAG(type);
                return NextResponse.json({ 
                    status: 'success', 
                    data: { type: RAGFactory.getInstance().getCurrentType() }
                });

            case 'add':
                return NextResponse.json(
                    await ragService.addDocument(body.content, body.metadata)
                );

            case 'search':
                return NextResponse.json(
                    await ragService.search(body.query, body.options)
                );

            case 'delete':
                return NextResponse.json(
                    await ragService.deleteDocument(body.docId)
                );

            case 'list':
                return NextResponse.json(
                    await ragService.listDocuments()
                );

            case 'status':
                return NextResponse.json(
                    await ragService.getDocumentStatus(body.docId)
                );

            default:
                return NextResponse.json({
                    status: 'error',
                    error: 'Invalid action'
                }, { status: 400 });
        }
    } catch (error) {
        return NextResponse.json({
            status: 'error',
            error: error instanceof Error ? error.message : String(error)
        }, { status: 500 });
    }
} 