"""Document router for FastAPI endpoints."""
from fastapi import APIRouter, HTTPException, Depends
from typing import Dict, Any, Optional, List
from service.document_service import DocumentService
from pydantic import BaseModel, Field
from api.dependencies import get_document_service

router = APIRouter()

# Pydantic models for request validation
class DocumentBase(BaseModel):
    content: str
    meta_data: Dict[str, Any] = Field(default_factory=dict)
    user_id: str = "admin"
    doc_type: str = "text"
    embedder_id: str = "alibaba:multimodal-embedding-v1"

class DocumentIdRequest(BaseModel):
    doc_id: str

class ClearKnowledgeBaseRequest(BaseModel):
    user_id: str

class SearchDocumentsRequest(BaseModel):
    query: str
    user_id: str = "admin"
    limit: int = 5
    embedder_id: str = "alibaba:multimodal-embedding-v1"
    filter_expr: Optional[str] = None
    min_score: float = 0.0

@router.post("/add")
async def add_document(
    request: DocumentBase,
    document_service: DocumentService = Depends(get_document_service)
):
    """Add a document to the knowledge base."""
    try:
        doc_id = await document_service.add_document(
            content=request.content,
            meta_data=request.meta_data,
            user_id=request.user_id,
            doc_type=request.doc_type,
            embedder_id=request.embedder_id
        )
        return {"doc_id": doc_id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/delete")
def delete_document(
    request: DocumentIdRequest,
    document_service: DocumentService = Depends(get_document_service)
):
    """Delete a document from the knowledge base."""
    try:
        success = document_service.delete_document(request.doc_id)
        if not success:
            raise HTTPException(status_code=404, detail="Document not found or could not be deleted")
        return {"success": success}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/clear")
async def clear_knowledge_base(
    request: ClearKnowledgeBaseRequest,
    document_service: DocumentService = Depends(get_document_service)
):
    """Clear all documents for a user."""
    try:
        success = await document_service.clear_knowledge_base(request.user_id)
        return {"success": success}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/exists")
def exists_document(
    request: DocumentIdRequest,
    document_service: DocumentService = Depends(get_document_service)
):
    """Check if a document exists."""
    try:
        exists = document_service.exists_document(request.doc_id)
        return {"exists": exists}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/update")
async def update_embedding(
    request: DocumentBase,
    document_service: DocumentService = Depends(get_document_service)
):
    """Update document embedding."""
    try:
        doc_id = await document_service.update_document(
            content=request.content,
            meta_data=request.meta_data,
            user_id=request.user_id,
            doc_type=request.doc_type,
            embedder_id=request.embedder_id
        )
        return {"doc_id": doc_id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/api/document/update")
async def api_update_document(
    request: DocumentBase,
    document_service: DocumentService = Depends(get_document_service)
):
    """Update a document in the knowledge base (alternative endpoint)."""
    return await update_embedding(request, document_service)

@router.post("/search")
async def search_documents(
    request: SearchDocumentsRequest,
    document_service: DocumentService = Depends(get_document_service)
):
    """Search for documents in the knowledge base."""
    try:
        results = await document_service.search_documents(
            query=request.query,
            user_id=request.user_id,
            limit=request.limit,
            embedder_id=request.embedder_id,
            filter_expr=request.filter_expr,
            min_score=request.min_score
        )
        return results
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e)) 