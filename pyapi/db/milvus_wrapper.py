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



class MilvusWrapper(Milvus):
    def __init__(self, *args, **kwargs):
        # Validate distance_threshold if provided
        if "distance_threshold" in kwargs:
            threshold = kwargs["distance_threshold"]
            if not isinstance(threshold, (int, float)) or threshold < 0 or threshold > 1:
                raise ValueError("distance_threshold must be a float between 0 and 1")
        super().__init__(*args, **kwargs)
        
        # Ensure collection exists
        try:
            self.create()
            logger.info(f"Successfully initialized collection: {self.collection}")
        except Exception as e:
            logger.error(f"Error creating collection: {e}")
            raise

    def search(self, query: str, limit: int = 5, filters: Optional[Dict[str, Any]] = None) -> List[Document]:
        """
        Search for documents in the database.

        Args:
            query (str): Query to search for
            limit (int): Number of search results to return
            filters (Optional[Dict[str, Any]]): Filters to apply while searching

        Returns:
            List[Document]: List of matching documents

        Notes:
            - Uses cosine distance for similarity search
            - distance_threshold (default: 0.6) filters results:
                - 0: Only exact matches
                - 1: All results included
                - Lower values = stricter matching
        """
        query_embedding = self.embedder.get_embedding(query)
        if query_embedding is None:
            logger.error(f"Error getting embedding for Query: {query}")
            return []

        # Configure search parameters with similarity threshold
        search_params = {
            "metric_type": "COSINE",
            "params": {
                "radius": self.kwargs.get("distance_threshold", 0.5)  # Similarity threshold
            }
        }

        results = self.client.search(
            collection_name=self.collection,
            data=[query_embedding],
            filter=self._build_expr(filters),
            output_fields=["*"],
            limit=limit,
            search_params=search_params
        )
      

        # Build search results
        search_results: List[Document] = []
        for result in results[0]:
            print(result.get("distance"), result["entity"].get("title", ''))
            search_results.append(
                Document(
                    id=result["id"],
                    name=result["entity"].get("name", None),
                    meta_data=result["entity"].get("meta_data", {}),
                    content=result["entity"].get("content", ""),
                    embedder=self.embedder,
                    embedding=result["entity"].get("vector", None),
                    usage=result["entity"].get("usage", None),
                )
            )

        return search_results

    def delete_document_from_vector_db(self, meta_doc_id: str) -> bool:
        """
        Delete a document from the vector database by its ID.

        Args:
            meta_doc_id (str): The ID of the document to delete

        Returns:
            bool: True if deletion was successful, False otherwise
        """
        try:
            if not self.exists():
                logger.error("Vector database does not exist or is not initialized")
                return False

            if not meta_doc_id:
                logger.warning("No document ID provided for deletion")
                return False

            expr = f'meta_data["id"] == "{meta_doc_id}"'
            result = self.client.delete(
                collection_name=self.collection,
                filter=expr
            )
            
            # Handle both list and dictionary return types from Milvus
            if isinstance(result, list):
                success = len(result) > 0
            else:
                success = bool(result.get('deleted_count', 0) > 0)

            if success:
                logger.info(f"Successfully deleted document with ID: {meta_doc_id}")
            return success

        except Exception as e:
            logger.error(f"Error deleting document: {e}")
            return False

   