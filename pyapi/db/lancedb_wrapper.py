from typing import List, Optional, Dict, Any, Tuple
from agno.vectordb.milvus import Milvus
from agno.document import Document
from agno.embedder import Embedder
from agno.utils.log import logger
from hashlib import md5

from agno.document import Document
from agno.embedder import Embedder
from agno.embedder.openai import OpenAIEmbedder
from agno.utils.log import logger
from agno.vectordb.base import VectorDb
from agno.vectordb.distance import Distance
from agno.vectordb.lancedb import LanceDb


try:
    import lancedb
    import pyarrow as pa
except ImportError:
    raise ImportError("`lancedb` not installed.")

from agno.utils.log import logger



class LanceDbWrapper(LanceDb):
    """
    A wrapper class for LanceDB with additional functionality.
    Inherits from agno.vectordb.lancedb.LanceDb
    """     
    
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)

    def _init_table(self) -> lancedb.db.LanceTable:

        ## warning: this is a workaround to avoid the issue with the meta_data field
        ## the meta_data field is now a JSON string, pa not support json type
        schema = pa.schema(
            [
                pa.field(
                    self._vector_col,
                    pa.list_(
                        pa.float32(),
                        len(self.embedder.get_embedding("test")),  # type: ignore
                    ),
                ),
                pa.field(self._id, pa.string()),
                pa.field("name", pa.string()),
                pa.field("meta_data", pa.string()),
                pa.field("content", pa.string()),
                pa.field("usage", pa.string()),
            ]
        )

        logger.debug(f"Creating table: {self.table_name}")
        tbl = self.connection.create_table(self.table_name, schema=schema, mode="overwrite", exist_ok=True)
        return tbl  # type: ignore
    
    def insert(self, documents: List[Document], filters: Optional[Dict[str, Any]] = None) -> None:
        """
        Insert documents into the database.

        Args:
            documents (List[Document]): List of documents to insert
            filters (Optional[Dict[str, Any]]): Filters to apply while inserting documents
        """
        import json
        
        logger.debug(f"Inserting {len(documents)} documents")
        data = []
        if len(documents) <= 0:
            logger.debug("No documents to insert")
            return

        for document in documents:
            document.embed(embedder=self.embedder)
            cleaned_content = document.content.replace("\x00", "\ufffd")
            doc_id = str(md5(cleaned_content.encode()).hexdigest())

            data.append(
                {
                    "id": doc_id,
                    "vector": document.embedding,
                    "name": document.name,
                    "meta_data": json.dumps(document.meta_data),  # Convert meta_data to JSON string
                    "content": cleaned_content,
                    "usage": document.usage,
                }
            )
            logger.debug(f"Parsed document: {document.name} ({document.meta_data})")

        if self.table is None:
            logger.error("Table not initialized. Please create the table first")
            return

        if not data:
            logger.debug("No new data to insert")
            return

        self.table.add(data)
        logger.debug(f"Inserted {len(data)} documents")

    
    def delete_document_from_vector_db(self, meta_doc_id: str) -> bool:
        """
        Delete a document from LanceDB by its meta_doc_id.
        
        Args:
            meta_doc_id (str): The ID of the document to delete
            
        Returns:
            bool: True if deletion was successful, False otherwise
        """
        try:
            if not self.exists():
                logger.error("LanceDB database does not exist or is not initialized")
                return False

            if not meta_doc_id:
                logger.warning("No document ID provided for deletion")
                return False

            # Get current count before deletion
            initial_count = len(self.table.to_pandas())
            
            # Since meta_data is now a JSON string, we need to use string matching
            # We'll look for the ID pattern in the JSON string
            where_clause = f"meta_data LIKE '%\"id\":\"{meta_doc_id}\"%'"
            self.table.delete(where_clause)
            
            # Get count after deletion to verify
            final_count = len(self.table.to_pandas())
            
            success = initial_count > final_count
            
            if success:
                logger.info(f"Successfully deleted document with ID: {meta_doc_id} from LanceDB")
            else:
                logger.warning(f"No document found with ID: {meta_doc_id} in LanceDB")
                
            return success

        except Exception as e:
            logger.error(f"Error deleting document from LanceDB: {e}")
            return False
   

    
   