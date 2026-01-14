from typing import List, Dict, Any, Optional
from pathlib import Path
from hashlib import md5
import logging
from agno.vectordb.base import VectorDb
from db.factory import get_vector_db
from config.model_config import get_embedder
from agno.knowledge.agent import AgentKnowledge
from agno.document.reader.base import Document
from agno.knowledge.pdf_url import PDFUrlReader,PDFUrlKnowledgeBase
from agno.knowledge.website import WebsiteReader,WebsiteKnowledgeBase
from agno.knowledge.pdf import PDFReader,PDFKnowledgeBase
from agno.knowledge.text import TextReader,TextKnowledgeBase
from agno.knowledge.docx import DocxReader,DocxKnowledgeBase
import time
import os
import html2text
from datetime import datetime

# Initialize gRPC logging
os.environ['GRPC_VERBOSITY'] = 'ERROR'
os.environ['GRPC_TRACE'] = 'none'

logger = logging.getLogger(__name__)
supportedKG = {
    "text": TextKnowledgeBase,  
    "pdf": PDFKnowledgeBase,    
    "pdf_url": PDFUrlKnowledgeBase,
    "website": WebsiteKnowledgeBase,
    "docx": DocxKnowledgeBase,
}

def get_id_from_content(content: str) -> str:
    cleaned_content = content.replace("\x00", "\ufffd")
    doc_id = md5(cleaned_content.encode()).hexdigest()
    return doc_id


def getKgByFileType(file_type: str) -> AgentKnowledge:
    if file_type not in supportedKG:
        raise ValueError(f"Unsupported file type: {file_type}")
    return supportedKG[file_type]

def transform_html_to_markdown(html_content: str) -> str:
    """Transform HTML content to markdown format.
    
    Args:
        html_content (str): The HTML content to transform
        
    Returns:
        str: The markdown formatted text
    """
    if not html_content:
        return ""
        
    try:
        # Initialize html2text with some common options
        h = html2text.HTML2Text()
        h.ignore_links = False
        h.ignore_images = False
        h.ignore_emphasis = False
        h.body_width = 0  # Don't wrap text
        
        # Convert HTML to markdown
        markdown_content = h.handle(html_content)
        
        # Clean up the markdown content
        markdown_content = markdown_content.strip()
        
        return markdown_content
    except Exception as e:
        logger.error(f"Error converting HTML to markdown: {e}")
        # Return original content if conversion fails
        return html_content

class DocumentService:
    def __init__(self):
        self.vector_db = None
        self.embedder_id = None
        self._supported_file_types = {
            "text": (".txt",),
            "pdf": (".pdf",),
            "docx": (".docx",),
        }
        self._supported_content_types = {
            "text", "richtext", "markdown",  "raw_text"
        }

    def _validate_chunk_params(self, chunk_size: int, chunk_overlap: int) -> None:
        """Validate chunking parameters.
        
        Args:
            chunk_size (int): Size of text chunks
            chunk_overlap (int): Overlap between chunks
            
        Raises:
            ValueError: If parameters are invalid
        """
        if chunk_size <= 0:
            raise ValueError("Chunk size must be positive")
            
        if chunk_overlap < 0 or chunk_overlap >= chunk_size:
            raise ValueError("Chunk overlap must be non-negative and less than chunk size")

    def _validate_file(self, file_path: str, expected_type: str) -> Path:
        """Validate file existence and type.
        
        Args:
            file_path (str): Path to the file
            expected_type (str): Expected file type (e.g., "pdf", "docx")
            
        Returns:
            Path: Validated Path object
            
        Raises:
            ValueError: If file path is invalid or file type doesn't match
            FileNotFoundError: If file doesn't exist
        """
        if not file_path:
            raise ValueError("File path cannot be empty")

        file_path_obj = Path(file_path)
        if not file_path_obj.exists():
            raise FileNotFoundError(f"File not found: {file_path}")

        allowed_extensions = self._supported_file_types.get(expected_type)
        if not allowed_extensions or file_path_obj.suffix.lower() not in allowed_extensions:
            raise ValueError(f"File must be a {expected_type.upper()} document, got: {file_path_obj.suffix}")

        return file_path_obj

    def _update_meta_data(self, doc: Document, meta_data: Dict[str, Any], file_path: Path) -> None:
        """Update document meta_data with file information.
        
        Args:
            doc (Document): Document to update
            meta_data (Dict[str, Any]): Original meta_data
            file_path (Path): Path to the source file
        """
        doc.meta_data.update(meta_data)
        doc.meta_data.update({
            "file_name": file_path.name,
            "file_size": file_path.stat().st_size,
            "created_at": str(file_path.stat().st_ctime),
            "modified_at": str(file_path.stat().st_mtime)
            
        })

    async def _process_document(
        self,
        file_path: Path,
        meta_data: Dict[str, Any],
        vector_db: VectorDb,
        doc_type: str
    ) -> str:
        """Process document using the provided reader.
        
        Args:
            file_path (Path): Path to the document
            reader: Document reader instance
            meta_data (Dict[str, Any]): Document meta_data
            vector_db (VectorDb): Vector database instance
            doc_type (str): Type of document being processed
            
        Returns:
            str: Document ID
            
        Raises:
            ValueError: If no content could be extracted
            Exception: For other processing errors
        """
        logger.info(f"Processing {doc_type.upper()} document: {file_path}")
        ## chunking

        kgClass = getKgByFileType(doc_type)
        kg = kgClass(path=file_path, vector_db=vector_db)
        for document_list in kg.document_lists:
            for doc in document_list:
                self._update_meta_data(doc, meta_data, file_path)
            kg.load_documents(document_list)   
        
        logger.info(f"Successfully added {doc_type.upper()} document with ID: {meta_data.get('id')}")
        return meta_data

    async def _add_document_base(
        self,
        file_path: str,
        meta_data: Dict[str, Any],
        embedder_id: str,
        doc_type: str,
        **reader_kwargs
    ) -> str:
        """Base method for adding documents to the knowledge base.
        
        Args:
            file_path (str): Path to the file
            meta_data (Dict[str, Any]): Document meta_data
            embedder_id (str): ID of the embedder to use
            doc_type (str): Type of document
            reader_class: Document reader class to use
            **reader_kwargs: Additional arguments for reader initialization
            
        Returns:
            str: Document ID
            
        Raises:
            ValueError: If parameters or file are invalid
            FileNotFoundError: If file doesn't exist
            Exception: For other errors during processing
        """
        try:
            # Validate file
            file_path_obj = self._validate_file(file_path, doc_type)
            
            # Validate chunk parameters if provided
            if "chunk_size" in reader_kwargs and "chunk_overlap" in reader_kwargs:
                self._validate_chunk_params(reader_kwargs["chunk_size"], reader_kwargs["chunk_overlap"])

            # Initialize vector database
            vector_db = self._get_or_init_vector_db(embedder_id)
            if not vector_db:
                raise Exception("Failed to initialize vector database")
            # Process document
            meta_data["embedder_id"] = embedder_id
            return await self._process_document(file_path_obj,  meta_data, vector_db, doc_type)
            
        except FileNotFoundError as e:
            logger.error(f"File not found error: {e}")
            raise
        except ValueError as e:
            logger.error(f"Validation error: {e}")
            raise
        except Exception as e:
            logger.error(f"Error processing {doc_type.upper()} document: {e}")
            raise

    async def _add_docx_document(
        self,
        file_path: str,
        meta_data: Dict[str, Any],
        embedder_id: str,
        chunk_size: int = 1000,
        chunk_overlap: int = 200
    ) -> str:
        """Add a DOCX document from local file system."""
        return await self._add_document_base(
            file_path=file_path,
            meta_data=meta_data,
            embedder_id=embedder_id,
            doc_type="docx",

        )

    async def _add_pdf_document(
        self,
        file_path: str,
        meta_data: Dict[str, Any],
        embedder_id: str,
        chunk_size: int = 1000,
        chunk_overlap: int = 200
    ) -> str:
        """Add a PDF document from local file system."""
        return await self._add_document_base(
            file_path=file_path,
            meta_data=meta_data,
            embedder_id=embedder_id,
            doc_type="pdf",
            chunk=True,
            chunk_size=chunk_size,
        )

    async def _add_text_document(
        self,
        file_path: str,
        meta_data: Dict[str, Any],
        embedder_id: str,
        chunk_size: int = 1000,
    ) -> str:
        """Add a text document from local file system."""
        return await self._add_document_base(
            file_path=file_path,
            meta_data=meta_data,
            embedder_id=embedder_id,
            doc_type="text",
        )

    async def _process_url_document(
        self,
        url: str,
        meta_data: Dict[str, Any],
        embedder_id: str,
        doc_type: str
    ) -> str:
        """Process document from URL using the provided reader.
        
        Args:
            url (str): URL to process
            reader: Document reader instance
            meta_data (Dict[str, Any]): Document meta_data
            vector_db (VectorDb): Vector database instance
            doc_type (str): Type of document being processed
            
        Returns:
            str: Document ID
            
        Raises:
            ValueError: If no content could be extracted
            Exception: For other processing errors
        """
        logger.info(f"Processing {doc_type.upper()} from URL: {url}")
        return await self._add_document_base(
            file_path=url,
            meta_data=meta_data,
            embedder_id=embedder_id,
            doc_type="text",
        )

    async def _add_pdf_url_document(
        self,
        url: str,
        meta_data: Dict[str, Any],
        embedder_id: str
    ) -> str:
        """Add a PDF document from URL."""
        return await self._add_document_base(
            file_path=url,
            meta_data=meta_data,
            embedder_id=embedder_id,
            doc_type="pdf_url"
        )

    async def _add_website_document(
        self,
        url: str,
        meta_data: Dict[str, Any],
        embedder_id: str,
        max_links: int = 10
    ) -> str:
        """Add a website document."""
        return await self._add_document_base(
            file_path=url,
            meta_data=meta_data,
            embedder_id=embedder_id,
            doc_type="website"
        )

    def _get_or_init_vector_db(self, embedder_id: Optional[str] = None):
        """Get existing vector db or initialize a new one if embedder changed."""
        if self.vector_db is None or self.embedder_id != embedder_id:
            # Use default embedder if none provided
            embedder_id = embedder_id or "alibaba:multimodal-embedding-v1"
            embedder = get_embedder(embedder_id)
            self.vector_db = get_vector_db(embedder)
            self.embedder_id = embedder_id
        return self.vector_db

    async def _add_raw_text(
        self,
        content: str,
        meta_data: Dict[str, Any],
        embedder_id: str,
        chunk_size: int = 1000,
        chunk_overlap: int = 100
    ) -> str:
        """Add raw text content to the knowledge base.
        
        Args:
            content (str): The text content to add
            meta_data (Dict[str, Any]): Document meta_data
            embedder_id (str): ID of the embedder to use
            chunk_size (int, optional): Size of text chunks. Defaults to 1000.
            chunk_overlap (int, optional): Overlap between chunks. Defaults to 200.
            
        Returns:
            str: Document ID
            
        Raises:
            ValueError: If content is empty
            Exception: For other errors during processing
        """
        try:
            if not content or not content.strip():
                raise ValueError("Content cannot be empty")

            # Validate chunk parameters
            if chunk_size > 0 and chunk_overlap >= 0:
                self._validate_chunk_params(chunk_size, chunk_overlap)

            # Initialize vector database and get embedder
            vector_db = self._get_or_init_vector_db(embedder_id)
            if not vector_db:
                raise Exception("Failed to initialize vector database")
            
            embedder = get_embedder(embedder_id)
            if not embedder:
                raise Exception("Failed to initialize embedder")

      
            # Update meta_data
            meta_data.update({
                "created_at": str(time.time()),
                "modified_at": str(time.time()),
                "content_type": "raw_text",
                "chunk_size": chunk_size,
                "chunk_overlap": chunk_overlap,
                "embedder_id": embedder_id
            })

            ## transform content to markdown
            content = transform_html_to_markdown(content)
            # Load into vector database
            doc = Document(content=content, meta_data=meta_data)
            
            kg = AgentKnowledge(vector_db=vector_db)
            docList = kg.chunking_strategy.chunk(doc)
            kg.load_documents(docList)
            logger.info(f"Successfully added raw text document with ID: {meta_data.get('id')}")
            return meta_data

        except ValueError as e:
            logger.error(f"Validation error: {e}")
            raise
        except Exception as e:
            logger.error(f"Error processing raw text: {e}")
            raise

    async def add_document(
        self,
        content: str,
        meta_data: Dict[str, Any],
        user_id: str,
        doc_type: str = "text",
        embedder_id: Optional[str] = None
    ) -> str:
        """Add a document to the knowledge base.
        
        Args:
            content: The document content or URL or file path depending on doc_type
            meta_data: Document meta_data (title, source, etc.)
            user_id: The ID of the user who owns the document
            doc_type: Type of document ("text", "pdf", "pdf_url", "website", "docx", "raw_text")
            embedder_id: Optional embedder ID in format "provider:model". If not provided, uses default embedder.
            **kwargs: Additional arguments specific to document type
                For pdf: chunk_size, chunk_overlap
                For website: max_links
                For docx: chunk_size, chunk_overlap
                For raw_text: chunk_size, chunk_overlap
                
        Returns:
            str: The ID of the added document
            
        Raises:
            ValueError: If doc_type is not supported
        """
    
        meta_data["user_id"] = user_id
        meta_data["source_type"] = doc_type
        meta_data['embedder_id'] = embedder_id
        
        try:
            if doc_type in self._supported_content_types:
                return await self._add_raw_text(content, meta_data, embedder_id, )
            elif doc_type == "text":
                return await self._add_text_document(content, meta_data, embedder_id)
            elif doc_type == "pdf":
                return await self._add_pdf_document(content, meta_data, embedder_id, )
            elif doc_type == "pdf_url":
                return await self._add_pdf_url_document(content, meta_data, embedder_id)
            elif doc_type == "website":
                return await self._add_website_document(content, meta_data, embedder_id, )
            elif doc_type == "docx":
                return await self._add_docx_document(content, meta_data, embedder_id, )
            else:
                raise ValueError(f"Unsupported document type: {doc_type}")
        except Exception as e:
            logger.error(f"Error adding document: {e}")
            raise

    async def get_document(self, doc_id: str, user_id: str) -> Optional[Dict[str, Any]]:
        """Get a document by ID."""
        if self.vector_db is None:
            return None
            
        doc = await self.vector_db.get_document(doc_id)
        if doc and doc.meta_data.get("user_id") == user_id:
            return {
                "id": doc.id,
                "content": doc.content,
                "meta_data": doc.meta_data
            }
        return None

   
    def delete_document(self, meta_doc_id: str) -> bool:
        """Delete a document from the knowledge base.
        
        Args:
            doc_id: The document ID to delete
            user_id: The ID of the user requesting deletion
            
        Returns:
            bool: True if deleted successfully
        """
        vector_db = self._get_or_init_vector_db()
        if vector_db is None:
            return False
        
        return  vector_db.delete_document_from_vector_db(meta_doc_id)
        
    def exists_document(self, meta_doc_id: str) -> bool:
        """Check if a document exists in the knowledge base."""
        vector_db = self._get_or_init_vector_db()
        if vector_db is None:
            return False
        
        ## assert meta_doc_id is str
        assert isinstance(meta_doc_id, str), "meta_doc_id must be a string"
        expr = f'meta_data["id"] == "{meta_doc_id}"'
        ## not use await here
        result = vector_db.client.query(
            collection_name=vector_db.collection,
            filter=expr,
        )
        if isinstance(result, list):
            return len(result) > 0
        else:
            return bool(result.get('deleted_count', 0) > 0)

    async def update_document(
        self,
        content: str,
        meta_data: Dict[str, Any],
        user_id: str,
        doc_type: str = "text",
        embedder_id: Optional[str] = None
    ) -> str:
        """Update a document in the knowledge base. If document exists, it will be deleted first.
        
        Args:
            content: The document content or URL or file path depending on doc_type
            meta_data: Document meta_data (title, source, etc.)
            user_id: The ID of the user who owns the document
            doc_type: Type of document ("text", "pdf", "pdf_url", "website", "docx", "raw_text")
            embedder_id: Optional embedder ID in format "provider:model". If not provided, uses default embedder.
            
        Returns:
            str: The ID of the updated document
            
        Raises:
            ValueError: If doc_type is not supported
            Exception: For other errors during processing
        """
        try:
            if not content or not content.strip():
                raise ValueError("Content cannot be empty")         
            # Check if document exists and delete it
            if meta_data.get("id") and self.exists_document(meta_data["id"]):
                logger.info(f"Deleting existing document with ID: {meta_data['id']}")
                self.delete_document(meta_data["id"])
            
            # Add new document
            return await self.add_document(
                content=content,
                meta_data=meta_data,
                user_id=user_id,
                doc_type=doc_type,
                embedder_id=embedder_id
            )
        except Exception as e:
            logger.error(f"Error updating document: {e}")
            raise

    async def search_documents(
        self,
        query: str,
        user_id: str,
        limit: int = 20,
        embedder_id: Optional[str] = None,
        filter_expr: Optional[str] = None,
        min_score: float = 0.0
    ) -> List[Dict[str, Any]]:
        """Search for documents in the knowledge base using semantic similarity.
        
        Args:
            query (str): The search query text
            user_id (str): The ID of the user performing the search
            limit (int, optional): Maximum number of results to return. Defaults to 5.
            embedder_id (str, optional): Embedder ID to use. If not provided, uses default embedder.
            filter_expr (str, optional): Additional filter expression for the vector database query.
            min_score (float, optional): Minimum similarity score threshold. Defaults to 0.0.
            
        Returns:
            List[Dict[str, Any]]: List of matching documents with their similarity scores
            
        Raises:
            ValueError: If query is empty or invalid
            Exception: For other errors during search
        """
        try:
            if not query or not query.strip():
                raise ValueError("Search query cannot be empty")

            # Initialize vector database and get embedder
            vector_db = self._get_or_init_vector_db(embedder_id)
            if not vector_db:
                raise Exception("Failed to initialize vector database")

            # Build filter expression to include user_id
            # base_filter = f'meta_data["user_id"] == "{user_id}"'
            # @todo 
            # if filter_expr:
            #     filter_expr = f"({base_filter}) && ({filter_expr})"
            # else:
            #     filter_expr = base_filter

            # Get query embedding
            query_embedding = vector_db.embedder.get_embedding(query)
            if query_embedding is None:
                raise Exception("Failed to generate embedding for query")

            # Configure search parameters
            search_params = {
                # "metric_type": "COSINE",
                # "params": {
                #     "radius": 0  # Similarity threshold
                # }
            }

            # Perform search
            results = vector_db.client.search(
                collection_name=vector_db.collection,
                data=[query_embedding],
                # filter=filter_expr,
                output_fields=["*"],
                limit=limit,
                search_params=search_params
            )

            # Format results
            formatted_results = []
            if results and len(results) > 0:
                
                for result in results[0]:
                    entity = result["entity"]
                    meta_data = entity.get("meta_data", {})
                    doc_embedder_id  =  meta_data.get('embedder_id') or embedder_id
                    distance = result.get("distance", 1.0)
                    formatted_results.append({
                        "id": meta_data.get("id"),
                        "title": meta_data.get("title", ""),
                        "summary": entity.get("summary", "") or entity.get("content", "")[:100]   ,
                        "meta_data": meta_data,
                        "embedder_id": doc_embedder_id,
                        "embedding_at": self._format_timestamp(meta_data.get("modified_at", "")),
                        "score": 1 - distance  # Convert distance to similarity score
                    })

            logger.info(f"Found {len(formatted_results)} documents matching query: {query}")
            return formatted_results

        except Exception as e:
            logger.error(f"Error searching documents: {e}")
            raise

    def _format_timestamp(self, timestamp_str: str) -> str:
        """Convert Unix timestamp string to human-readable format.
        
        Args:
            timestamp_str (str): Unix timestamp string
            
        Returns:
            str: Human-readable datetime string in format 'YYYY-MM-DD HH:MM:SS'
        """
        try:
            if not timestamp_str:
                return ""
            timestamp = float(timestamp_str)
            return datetime.fromtimestamp(timestamp).strftime('%Y-%m-%d %H:%M:%S')
        except (ValueError, TypeError):
            return timestamp_str

   