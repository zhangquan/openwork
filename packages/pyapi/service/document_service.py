"""Document handling service using agno framework.

Provides high-level document processing capabilities using agno's document and knowledge base features.
"""

from typing import List, Optional, Dict, Any, Union, Tuple
import uuid
from datetime import datetime

from agno.document import Document
from agno.embedder.base import Embedder
from agno.knowledge.agent import AgentKnowledge
from agno.knowledge.combined import CombinedKnowledgeBase
from agno.knowledge.pdf import PDFKnowledgeBase
from agno.knowledge.text import TextKnowledgeBase
from agno.knowledge.website import WebsiteKnowledgeBase
from agno.knowledge.csv import CSVKnowledgeBase
from agno.knowledge.json import JSONKnowledgeBase
# from agno.knowledge.arxiv import ArxivKnowledgeBase
# from agno.knowledge.youtube import YouTubeKnowledgeBase

from service.exceptions import DocumentTypeError, DocumentProcessingError
from db.factory import get_document_db

class DocumentService:
    """Service for handling document processing and knowledge base management."""
    
    # Knowledge base mapping
    KNOWLEDGE_BASES = {
        "pdf": PDFKnowledgeBase,
        "txt": TextKnowledgeBase,
        "website": WebsiteKnowledgeBase,
        "csv": CSVKnowledgeBase,
        "json": JSONKnowledgeBase,
        # "arxiv": ArxivKnowledgeBase,
        # "youtube": YouTubeKnowledgeBase
    }
    
    def __init__(self, embedder: Optional[Embedder] = None):
        """Initialize document service.
        
        Args:
            embedder: Optional embedder for document vectorization
        """
        self.embedder = embedder
        self.db = get_document_db(embedder)

    async def process_documents(
        self,
        doc_type: str,
        contents: Union[str, List[str]],
        metadata: Optional[Dict[str, Any]] = None
    ) -> Tuple[str, List[Document]]:
        """Process one or more documents.
        
        Args:
            doc_type: Document type (pdf, txt, website, etc)
            contents: Document content(s) or URL(s)
            metadata: Optional metadata to attach
            
        Returns:
            Tuple of (document_id, list of documents)
            
        Raises:
            DocumentProcessingError: If processing fails
        """
        try:
            # Create knowledge base
            kb = await self._create_knowledge_base(doc_type, contents)
            
            # Load documents
            docs = await kb.load(metadata=metadata)
            if not docs:
                raise DocumentProcessingError("No documents were processed")
            
            # Generate document ID and update documents
            doc_id = str(uuid.uuid4())
            for doc in docs:
                doc.id = doc_id
                doc.meta_data.update({
                    "processed_at": datetime.now().isoformat(),
                    "original_type": doc_type
                })
                
                # Generate embeddings if embedder available
                if self.embedder:
                    doc.embedder = self.embedder
                    doc.embed()
            
            # Store in database
            await self.db.store_documents(doc_id, docs)
            
            return doc_id, docs
        except Exception as e:
            raise DocumentProcessingError(f"Failed to process documents: {str(e)}")

    async def get_document(self, doc_id: str) -> Optional[Document]:
        """Get document by ID."""
        try:
            return await self.db.get_document(doc_id)
        except Exception as e:
            raise DocumentProcessingError(f"Failed to get document: {str(e)}")

    async def delete_document(self, doc_id: str) -> bool:
        """Delete document by ID."""
        try:
            return await self.db.delete_document(doc_id)
        except Exception as e:
            raise DocumentProcessingError(f"Failed to delete document: {str(e)}")

    async def search_similar(
        self,
        query: str,
        limit: int = 5
    ) -> List[Document]:
        """Search for similar documents."""
        try:
            return await self.db.search_similar(query, limit)
        except Exception as e:
            raise DocumentProcessingError(f"Failed to search documents: {str(e)}")

    async def create_knowledge_base(
        self,
        sources: Dict[str, Union[str, List[str]]],
        vector_db: Any,
        metadata: Optional[Dict[str, Any]] = None
    ) -> AgentKnowledge:
        """Create a combined knowledge base from multiple sources.
        
        Args:
            sources: Dict mapping document types to contents/URLs
            vector_db: Vector database for storage
            metadata: Optional metadata to attach
            
        Returns:
            Combined knowledge base
            
        Example:
            sources = {
                "pdf": ["doc1.pdf", "doc2.pdf"],
                "website": "https://example.com",
                "txt": "Some text content"
            }
        """
        try:
            knowledge_bases = []
            
            for doc_type, content in sources.items():
                kb = await self._create_knowledge_base(doc_type, content, vector_db)
                knowledge_bases.append(kb)
            
            # Combine knowledge bases
            combined_kb = CombinedKnowledgeBase(
                knowledge_bases=knowledge_bases,
                vector_db=vector_db
            )
            
            # Load combined knowledge base
            await combined_kb.load(metadata=metadata)
            
            return combined_kb
        except Exception as e:
            raise DocumentProcessingError(f"Failed to create knowledge base: {str(e)}")

    async def _create_knowledge_base(
        self,
        doc_type: str,
        content: Union[str, List[str]],
        vector_db: Optional[Any] = None
    ) -> AgentKnowledge:
        """Create a knowledge base for a specific document type."""
        kb_class = self.KNOWLEDGE_BASES.get(doc_type.lower())
        if not kb_class:
            raise DocumentTypeError(f"Unsupported document type: {doc_type}")
            
        if isinstance(content, list):
            if doc_type in ["pdf", "csv", "json"]:
                kb = kb_class(files=content, vector_db=vector_db)
            elif doc_type in ["website", "youtube", "arxiv"]:
                kb = kb_class(urls=content, vector_db=vector_db)
            else:
                kb = kb_class(texts=content, vector_db=vector_db)
        else:
            if doc_type in ["website", "youtube", "arxiv"]:
                kb = kb_class(urls=[content], vector_db=vector_db)
            else:
                kb = kb_class(texts=[content], vector_db=vector_db)
                
        return kb 