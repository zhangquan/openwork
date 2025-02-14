from typing import Dict, Any, Optional
import os
from .rag import NaiveRAG
from .embedding import EmbeddingFunc, ollama_embed

class NaiveRAGAPI:
    def __init__(self, working_dir: str):
        """Initialize NaiveRAG API.
        
        Args:
            working_dir: Working directory for storage
        """
        # Initialize embedding function
        embedding_func = EmbeddingFunc(
            embedding_dim=768,
            max_token_size=8192,
            func=lambda texts: ollama_embed(
                texts,
                embed_model="nomic-embed-text"
            )
        )
        
        # Initialize RAG system
        self.naive_rag = NaiveRAG(
            working_dir=os.path.join(working_dir, "naive_rag"),
            embedding_func=embedding_func
        )
    
    async def add_document(self, content: str, metadata: dict = None) -> Dict[str, Any]:
        """Add a document to the naive RAG system."""
        try:
            doc_id = await self.naive_rag.add_document(content, metadata)
            return {
                'id': doc_id,
                'status': 'success'
            }
        except Exception as e:
            return {
                'status': 'error',
                'error': str(e)
            }
    
    async def query(
        self,
        question: str,
        top_k: int = 3,
        filter_: Optional[Dict] = None
    ) -> Dict[str, Any]:
        """Query the naive RAG system."""
        try:
            results = await self.naive_rag.search(
                query=question,
                top_k=top_k,
                filter_=filter_,
                min_score=0.0,
                rerank=True,
                dedup=True,
                dedup_threshold=0.95,
                aggregate_by_doc=True,
                max_chunks_per_doc=3
            )
            return {
                'status': 'success',
                'results': results
            }
        except Exception as e:
            return {
                'status': 'error',
                'error': str(e)
            }
    
    async def delete_document(self, doc_id: str) -> Dict[str, Any]:
        """Delete a document from the naive RAG system."""
        try:
            await self.naive_rag.delete_document(doc_id)
            return {
                'status': 'success',
                'id': doc_id
            }
        except Exception as e:
            return {
                'status': 'error',
                'error': str(e)
            }
    
    async def list_documents(self) -> Dict[str, Any]:
        """List all documents in the naive RAG system."""
        try:
            docs = await self.naive_rag.list_documents()
            return {
                'status': 'success',
                'documents': docs
            }
        except Exception as e:
            return {
                'status': 'error',
                'error': str(e)
            }
            
    async def get_doc_status(self, doc_id: str) -> Dict[str, Any]:
        """Get document status."""
        try:
            status = await self.naive_rag.get_doc_status(doc_id)
            if status is None:
                return {
                    'status': 'error',
                    'error': 'Document not found'
                }
            return {
                'status': 'success',
                'document': status
            }
        except Exception as e:
            return {
                'status': 'error',
                'error': str(e)
            }
    
    async def reembed_document(self, content: str, metadata: Optional[Dict] = None) -> Dict[str, Any]:
        """Reembed a document's chunks with current embedding function.
        
        Args:
            doc_id: Document ID to reembed
            
        Returns:
            Status response
        """
        try:
            success = await self.naive_rag.reembed_document(content, metadata)
            if not success:
                return {
                    'status': 'error',
                    'error': 'Document not found'
                }
            return {
                'status': 'success',
            }
        except Exception as e:
            print(f"Error: {e}")
            return {
                'status': 'error',
                'error': str(e)
            } 