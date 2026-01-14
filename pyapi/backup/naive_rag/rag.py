from typing import List, Dict, Any, Optional, AsyncGenerator, Callable
import os
import json
import asyncio
from datetime import datetime
from langchain.text_splitter import RecursiveCharacterTextSplitter
from lightrag.utils import compute_mdhash_id
from .storage import DocumentStore
from .embedding import EmbeddingFunc

class DocumentStatus:
    """Document status constants."""
    PROCESSING = "processing"
    COMPLETED = "completed"
    ERROR = "error"
    DELETED = "deleted"

class NaiveRAG:
    """A naive implementation of RAG using LanceDB for vector storage."""
    
    def __init__(
        self,
        working_dir: str,
        embedding_func: EmbeddingFunc,
        chunk_size: int = 500,
        chunk_overlap: int = 50,
    ):
        """Initialize the RAG system.
        
        Args:
            working_dir: Directory for storing data
            embedding_func: Function to generate embeddings
            chunk_size: Size of text chunks
            chunk_overlap: Overlap between chunks
        """
        self.working_dir = working_dir
        os.makedirs(working_dir, exist_ok=True)
        
        # Initialize storage
        self.store = DocumentStore(working_dir, embedding_func.embedding_dim)
        
        # Initialize embedding function
        self.embedding_func = embedding_func
        
        # Initialize text splitter
        self.text_splitter = RecursiveCharacterTextSplitter(
            chunk_size=chunk_size,
            chunk_overlap=chunk_overlap,
            separators=["\n\n", "\n", ". ", " ", ""]
        )
        
        # Background tasks
        self.background_tasks = {}
    
    async def _process_document(self, content: str, doc_id: str, metadata: Optional[Dict] = None):
        """Process document in background."""
        try:
            # Split text into chunks
            chunks = self.text_splitter.split_text(content)
            
            # Get embeddings for chunks
            chunk_embeddings = await self.embedding_func(chunks)
            
            print(f"Chunk embeddings: {chunk_embeddings}")
            # Prepare chunks for storage
            chunk_records = []
            for i, (chunk, embedding) in enumerate(zip(chunks, chunk_embeddings)):
                chunk_record = {
                    "id": f"{doc_id}_chunk_{i}",
                    "doc_id": doc_id,
                    "content": chunk,
                    "vector": embedding,
                    "chunk_index": i,
                    "metadata": json.dumps(metadata or {})
                }
                chunk_records.append(chunk_record)
            
            # Store chunks
            await self.store.add_chunks(chunk_records)
            
            # Update document status
            await self.store.update_doc_status(
                doc_id,
                status=DocumentStatus.COMPLETED,
                metadata=metadata
            )
            
            print(f"Document processing completed: {doc_id}")
            
        except Exception as e:
            error_msg = str(e)
            print(f"Error processing document {doc_id}: {error_msg}")
            await self.store.update_doc_status(
                doc_id,
                status=DocumentStatus.ERROR,
                error=error_msg,
                metadata=metadata
            )
    
    async def add_document(self, content: str, metadata: Optional[Dict] = None) -> str:
        """Add a document to the RAG system.
        
        Args:
            content: Document content
            metadata: Optional metadata
            
        Returns:
            Document ID
        """
        # Generate document ID
        doc_id = compute_mdhash_id(content, prefix="doc-")
        
        # Create initial status
        await self.store.update_doc_status(
            doc_id,
            status=DocumentStatus.PROCESSING,
            metadata=metadata
        )
        
        # Start background processing
        task = asyncio.create_task(self._process_document(content, doc_id, metadata))
        self.background_tasks[doc_id] = task
        
        return doc_id
    
    async def search(
        self,
        query: str,
        top_k: int = 3,
        filter_: Optional[Dict] = None,
        metric: str = "cosine",
        min_score: float = 0.0,
        rerank: bool = False,
        dedup: bool = False,
        dedup_threshold: float = 0.95,
        aggregate_by_doc: bool = False,
        max_chunks_per_doc: int = 3,
    ) -> List[Dict[str, Any]]:
        """Search for relevant chunks.
        
        Args:
            query: Search query
            top_k: Number of relevant chunks to retrieve
            filter_: Optional filter for vector search
            metric: Similarity metric ('cosine', 'l2', 'dot')
            min_score: Minimum similarity score threshold
            rerank: Whether to rerank results by content similarity
            dedup: Whether to remove near-duplicate chunks
            dedup_threshold: Similarity threshold for deduplication
            aggregate_by_doc: Whether to aggregate chunks by document
            max_chunks_per_doc: Maximum chunks to return per document
            
        Returns:
            List of relevant chunks with scores
        """
        # Get query embedding
        query_embedding = (await self.embedding_func([query]))[0]
        
        # Search chunks with advanced parameters
        return await self.store.search_chunks(
            query_vector=query_embedding,
            top_k=top_k,
            filter_=filter_,
            metric=metric,
            min_score=min_score,
            rerank=rerank,
            dedup=dedup,
            dedup_threshold=dedup_threshold,
            aggregate_by_doc=aggregate_by_doc,
            max_chunks_per_doc=max_chunks_per_doc
        )
    
    async def delete_document(self, doc_id: str):
        """Delete a document and its chunks.
        
        Args:
            doc_id: Document ID to delete
        """
        # Check document status
        doc_status = await self.store.get_doc_status(doc_id)
        if doc_status.get("status") == DocumentStatus.PROCESSING:
            raise ValueError("Cannot delete document while it's being processed")
        
        # Delete from storage
        await self.store.delete_document(doc_id)
        
        # Clean up background task if exists
        if doc_id in self.background_tasks:
            del self.background_tasks[doc_id]
    
    async def get_doc_status(self, doc_id: str) -> Optional[Dict[str, Any]]:
        """Get document status.
        
        Args:
            doc_id: Document ID
            
        Returns:
            Document status or None if not found
        """
        return await self.store.get_doc_status(doc_id)
    
    async def list_documents(self) -> List[Dict[str, Any]]:
        """List all documents in the system.
        
        Returns:
            List of documents with their status
        """
        return await self.store.list_documents()

    async def reembed_document(self,  content: str, metadata: Optional[Dict] = None) -> bool:
        """Reembed a document's chunks with the current embedding function.
        
        Args:
            content: content to reembed
            
        Returns:
            True if successful, False if document not found
        """
       
           # Generate document ID
        print(f"reembed_document: {content}", "metadata: {metadata}")
        doc_id = compute_mdhash_id(content, prefix="doc-")
        print(f"docid: {doc_id}")
        # Get document status and metadata
        doc_status = await self.store.get_doc_status(doc_id)
        print(f"Document status: {doc_status}")
        if not doc_status:
            print(f"Reembedding document: {content}")
            await self.add_document(content, metadata)
            return True 
        print(f"Document status: {doc_status}")
        # If document exists, check its status
        if doc_status and doc_status.get("status") in [DocumentStatus.PROCESSING]:
            return False
            
        # Get all chunks for this document
        chunks = await self.store.get_doc_chunks(doc_id)
        
        # If document exists, reconstruct and re-add
        if chunks:
            # Delete old document and its chunks
            await self.delete_document(doc_id)
            # Re-add document with same content and metadata
            await self.add_document(content, metadata)
        
        return True
