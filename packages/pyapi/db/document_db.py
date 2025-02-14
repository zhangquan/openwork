"""Document database handling.

This module provides document storage and retrieval functionality using SQLite for metadata
and Milvus for vector storage.
"""

import json
from typing import Dict, Any, List, Optional
import sqlite3
from datetime import datetime

from agno.document import Document
from agno.vectordb.milvus import Milvus

class DocumentDB:
    """Document database handler using SQLite and Milvus."""
    
    def __init__(self, sqlite_path: str, milvus: Optional[Milvus] = None):
        """Initialize document database.
        
        Args:
            sqlite_path: Path to SQLite database file
            milvus: Optional Milvus instance for vector storage
        """
        self.sqlite_path = sqlite_path
        self.milvus = milvus
        self._init_db()
        
    def _init_db(self):
        """Initialize SQLite database schema."""
        with sqlite3.connect(self.sqlite_path) as conn:
            conn.execute("""
                CREATE TABLE IF NOT EXISTS documents (
                    id TEXT PRIMARY KEY,
                    content TEXT NOT NULL,
                    metadata TEXT,
                    embedding TEXT,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            """)
            conn.commit()
            
    async def store_documents(self, doc_id: str, documents: List[Document]) -> bool:
        """Store documents in database.
        
        Args:
            doc_id: Document ID
            documents: List of Document objects
            
        Returns:
            True if successful
            
        Raises:
            Exception: If storage fails
        """
        try:
            with sqlite3.connect(self.sqlite_path) as conn:
                for doc in documents:
                    # Store document data
                    conn.execute(
                        """
                        INSERT INTO documents (id, content, metadata, embedding)
                        VALUES (?, ?, ?, ?)
                        """,
                        (
                            doc_id,
                            doc.content,
                            json.dumps(doc.meta_data),
                            json.dumps(doc.embedding) if doc.embedding else None
                        )
                    )
                    
                    # Store vector embeddings if available
                    if self.milvus and doc.embedding:
                        await self.milvus.add_texts(
                            texts=[doc.content],
                            metadatas=[{"doc_id": doc_id}],
                            ids=[doc_id]
                        )
                        
                conn.commit()
            return True
        except Exception as e:
            raise Exception(f"Failed to store documents: {str(e)}")
            
    async def get_document(self, doc_id: str) -> Optional[Document]:
        """Get document by ID.
        
        Args:
            doc_id: Document ID
            
        Returns:
            Document object if found, None otherwise
            
        Raises:
            Exception: If retrieval fails
        """
        try:
            with sqlite3.connect(self.sqlite_path) as conn:
                cursor = conn.execute(
                    "SELECT content, metadata, embedding FROM documents WHERE id = ?",
                    (doc_id,)
                )
                row = cursor.fetchone()
                
                if not row:
                    return None
                    
                content, metadata, embedding = row
                return Document(
                    content=content,
                    id=doc_id,
                    meta_data=json.loads(metadata) if metadata else {},
                    embedding=json.loads(embedding) if embedding else None
                )
        except Exception as e:
            raise Exception(f"Failed to get document: {str(e)}")
            
    async def delete_document(self, doc_id: str) -> bool:
        """Delete document by ID.
        
        Args:
            doc_id: Document ID
            
        Returns:
            True if document was deleted, False if not found
            
        Raises:
            Exception: If deletion fails
        """
        try:
            with sqlite3.connect(self.sqlite_path) as conn:
                cursor = conn.execute(
                    "DELETE FROM documents WHERE id = ?",
                    (doc_id,)
                )
                
                # Delete from vector store if available
                if self.milvus:
                    await self.milvus.delete([doc_id])
                    
                conn.commit()
                return cursor.rowcount > 0
        except Exception as e:
            raise Exception(f"Failed to delete document: {str(e)}")
            
    async def search_similar(
        self,
        query: str,
        limit: int = 5
    ) -> List[Document]:
        """Search for similar documents using vector similarity.
        
        Args:
            query: Search query
            limit: Maximum number of results
            
        Returns:
            List of Document objects with similarity scores in metadata
            
        Raises:
            Exception: If search fails or vector store not available
        """
        if not self.milvus:
            raise Exception("Vector store not available")
            
        try:
            results = await self.milvus.similarity_search_with_score(
                query=query,
                k=limit
            )
            
            docs = []
            for doc, score in results:
                doc_id = doc.metadata["doc_id"]
                stored_doc = await self.get_document(doc_id)
                if stored_doc:
                    stored_doc.meta_data["similarity_score"] = float(score)
                    docs.append(stored_doc)
                    
            return docs
        except Exception as e:
            raise Exception(f"Failed to search documents: {str(e)}") 