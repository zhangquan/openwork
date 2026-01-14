"""Database initialization and shared database objects.

This module provides centralized database initialization and shared database objects
for the entire application. All agents and services should use these shared instances.
"""

from pathlib import Path
from typing import Optional
import os

from agno.memory.db.sqlite import SqliteMemoryDb
from agno.storage.agent.sqlite import SqliteAgentStorage
from agno.vectordb.milvus import Milvus
from agno.embedder.base import Embedder
from agno.vectordb.lancedb import LanceDb, SearchType
from db.lancedb_wrapper import LanceDbWrapper
from config.config import config
## no support for now
from db.milvus_wrapper import MilvusWrapper


# Initialize database path
sqlite_db_path = Path(config.DATA_DIR) / config.sqlite.database_path
milvus_db_path = Path(config.DATA_DIR) / config.milvus.data_path
lancedb_db_path = Path(config.DATA_DIR) / config.lancedb.data_path

# Shared database instances
_memory_db: Optional[SqliteMemoryDb] = None
_session_db: Optional[SqliteAgentStorage] = None
_vector_db: Optional[Milvus] = None


def get_memory_db() -> SqliteMemoryDb:
    """Get the shared memory database instance.
    Will initialize the database if not already initialized.
    
    Returns:
        The initialized memory database instance
    """
    global _memory_db
    if _memory_db is None:
        _memory_db = SqliteMemoryDb(
            table_name=config.sqlite.memory_table,
            db_file=str(sqlite_db_path)
        )
    return _memory_db

def get_session_db() -> SqliteAgentStorage:
    """Get the shared session database instance.
    Will initialize the database if not already initialized.
    
    Returns:
        The initialized session database instance
    """
    global _session_db
    if _session_db is None:
        _session_db = SqliteAgentStorage(
            table_name=config.sqlite.session_table,
            db_file=str(sqlite_db_path)
        )
    return _session_db

def get_vector_db(embedder: Embedder) -> Milvus:
    """Get the shared vector database instance.
    Will initialize the database if not already initialized.
    
    Args:
        embedder: The embedder instance to use for vector database initialization
    
    Returns:
        The initialized vector database instance
    """
    global _vector_db
    if _vector_db is None:
        # Get the absolute paths
        current_dir = os.path.abspath(os.getcwd())
        vector_db_path = os.path.abspath(str(milvus_db_path))
        
        # Create the vector db directory if it doesn't exist
        os.makedirs(os.path.dirname(vector_db_path), exist_ok=True)
        
        # Get the relative path from current directory to vector db
        relative_path = os.path.relpath(vector_db_path, current_dir)

        print(relative_path)
        
        _vector_db = MilvusWrapper(
            collection=config.milvus.collection_name,
            embedder=embedder,
            uri=relative_path
        )
       
        # _vector_db = LanceDbWrapper(
        #     table_name=config.lancedb.collection_name,
        #     embedder=embedder,
        #     uri= lancedb_db_path,
        #     search_type=SearchType.hybrid,
        # )
    return _vector_db   
