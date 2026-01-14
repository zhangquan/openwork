import os
from dataclasses import dataclass, field
from typing import Dict, List, Optional, Set
import lancedb
import pyarrow as pa
from lightrag.base import BaseVectorStorage, StorageNameSpace
from lightrag.utils import EmbeddingFunc, logger

@dataclass
class LanceVectorDBStorage(BaseVectorStorage):
    """Vector storage implementation using LanceDB."""
    
    namespace: str
    global_config: dict
    embedding_func: EmbeddingFunc
    meta_fields: Set[str] = field(default_factory=set)
    
    def __post_init__(self):
        """Initialize LanceDB connection and table."""
        # Get database path from global config
        db_path = os.path.join(
            self.global_config["working_dir"], "./lancedb"
        )
        
        # Connect to LanceDB
        self.db = lancedb.connect(db_path)
        self.table_name = f"lancedb_{self.namespace}"
        
        # Initialize table if it doesn't exist
        if self.table_name not in self.db.table_names():
            # Create schema with vector field and meta fields
            schema = [
                ("id", pa.string()),
                ("content", pa.string()),
                ("vector", pa.list_(pa.float32(), self.embedding_func.embedding_dim)),
            ]
            
            # Add meta fields to schema
            for field in self.meta_fields:
                schema.append((field, pa.string()))
            
            # Create table with schema
            self.db.create_table(self.table_name, schema=pa.schema(schema))
        
        # Get table reference
        self.table = self.db.open_table(self.table_name)
    
    async def query(self, query: str, top_k: int) -> List[Dict]:
        """Query vectors by content similarity.
        
        Args:
            query: Query text
            top_k: Number of results to return
            
        Returns:
            List of dictionaries containing id, content and meta fields
        """
      
        # Get query embedding
        query_embedding = await self.embedding_func([query])
        query_vector = query_embedding[0]
        
        # Search similar vectors
        results = self.table.search(query_vector).limit(top_k).to_list()
        # Format results
        formatted_results = []
        for result in results:
            item = {
                "id": result["id"],
                "content": result["content"]
            }
            # Add meta fields if present
            for field in self.meta_fields:
                if field in result:
                    item[field] = result[field]
            formatted_results.append(item)
            
        return formatted_results
    
    async def upsert(self, data: Dict[str, Dict]):
        """Insert or update vectors.
        
        Args:
            data: Dictionary mapping IDs to dictionaries containing content and meta fields
        """
        if not data:
            logger.warning("You insert an empty data to vector DB")
            return
            
        # Prepare data for insertion
        records = []
        contents = []
        for id_, item in data.items():
            record = {
                "id": id_,
                "content": item["content"]
            }
            contents.append(item["content"])
            
            # Add meta fields if present
            for field in self.meta_fields:
                if field in item:
                    record[field] = item[field]
            records.append(record)
        
        # Get embeddings for contents
        embeddings = await self.embedding_func(contents)
        
        # Add embeddings to records
        for record, embedding in zip(records, embeddings):
            record["vector"] = embedding
        
        # Delete existing records with same IDs
        self.table.delete(f"id IN ({','.join(str(r['id']) for r in records)})")
        
        # Insert new records
        self.table.add(records)
    
    async def delete(self, ids: List[str]):
        """Delete vectors by IDs.
        
        Args:
            ids: List of IDs to delete
        """
        self.table.delete(f"id IN {ids}")
    
    async def delete_entity(self, entity_name: str):
        """Delete vectors by entity name.
        
        Args:
            entity_name: Entity name to delete
        """
        if "entity_name" not in self.meta_fields:
            logger.warning("Cannot delete by entity_name - field not in meta_fields")
            return
            
        self.table.delete(f"entity_name = '{entity_name}'")
    
    async def delete_entity_relation(self, entity_name: str):
        """Delete vectors by entity name in relationships.
        
        Args:
            entity_name: Entity name to delete
        """
        if "src_id" not in self.meta_fields or "tgt_id" not in self.meta_fields:
            logger.warning("Cannot delete by entity relation - required fields not in meta_fields")
            return
            
        self.table.delete(f"src_id = '{entity_name}' OR tgt_id = '{entity_name}'") 