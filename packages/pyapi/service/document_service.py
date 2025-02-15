from typing import List, Dict, Any, Optional
from pathlib import Path

from agent.agentic_rag import get_agentic_rag_agent
from db.factory import get_vector_db
from config.model_config import get_model_and_embedder


class DocumentService:
    def __init__(self, embedder_id: str = "qwen:multimodal-embedding-v1"):
        # Use a default model ID since we only need the embedder
        _, embedder = get_model_and_embedder("qwen:qwen-turbo", embedder_id)
        self.vector_db = get_vector_db(embedder)

    async def add_document(
        self,
        content: str,
        metadata: Dict[str, Any],
        user_id: str
    ) -> str:
        """Add a document to the knowledge base.
        
        Args:
            content: The document content
            metadata: Document metadata (title, source, etc.)
            user_id: The ID of the user who owns the document
            
        Returns:
            str: The ID of the added document
        """
        metadata["user_id"] = user_id
        doc_id = await self.vector_db.add_documents(
            texts=[content],
            metadatas=[metadata]
        )
        return doc_id[0]

    async def get_document(self, doc_id: str, user_id: str) -> Optional[Dict[str, Any]]:
        """Get a document by ID.
        
        Args:
            doc_id: The document ID
            user_id: The ID of the user requesting the document
            
        Returns:
            Optional[Dict]: Document data if found and accessible
        """
        doc = await self.vector_db.get_document(doc_id)
        if doc and doc.metadata.get("user_id") == user_id:
            return {
                "id": doc.id,
                "content": doc.content,
                "metadata": doc.metadata
            }
        return None

    async def search_documents(
        self,
        query: str,
        user_id: str,
        limit: int = 5
    ) -> List[Dict[str, Any]]:
        """Search documents using semantic search.
        
        Args:
            query: The search query
            user_id: The ID of the user
            limit: Maximum number of results
            
        Returns:
            List of matching documents
        """
        results = await self.vector_db.similarity_search(
            query=query,
            filter={"user_id": user_id},
            k=limit
        )
        
        return [
            {
                "id": doc.id,
                "content": doc.content,
                "metadata": doc.metadata,
                "score": score
            }
            for doc, score in results
        ]

    async def delete_document(self, doc_id: str, user_id: str) -> bool:
        """Delete a document from the knowledge base.
        
        Args:
            doc_id: The document ID to delete
            user_id: The ID of the user requesting deletion
            
        Returns:
            bool: True if deleted successfully
        """
        doc = await self.get_document(doc_id, user_id)
        if doc:
            return await self.vector_db.delete_documents([doc_id])
        return False

    async def clear_knowledge_base(self, user_id: str) -> bool:
        """Clear all documents from a user's knowledge base.
        
        Args:
            user_id: The ID of the user whose documents should be cleared
            
        Returns:
            bool: True if cleared successfully
        """
        try:
            # Get all document IDs for the user
            results = await self.vector_db.similarity_search(
                query="",  # Empty query to match all documents
                filter={"user_id": user_id},
                k=1000  # Large number to get all documents
            )
            
            # Extract document IDs
            doc_ids = [doc.id for doc, _ in results]
            
            if doc_ids:
                # Delete all found documents
                return await self.vector_db.delete_documents(doc_ids)
            return True  # Return true if no documents found (already clear)
        except Exception as e:
            print(f"Error clearing knowledge base: {e}")
            return False