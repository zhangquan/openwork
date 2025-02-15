"""Database initialization and shared database objects.

This module provides centralized database initialization and shared database objects
for the entire application. All agents and services should use these shared instances.
"""

from pathlib import Path
from typing import Optional

from agno.memory.db.sqlite import SqliteMemoryDb
from agno.storage.agent.sqlite import SqliteAgentStorage
from agno.vectordb.milvus import Milvus
from agno.embedder.base import Embedder

from config.config import config


# Initialize database path
db_path = Path(config.DATA_DIR) / config.sqlite.database_path
db_path.parent.mkdir(parents=True, exist_ok=True)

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
            db_file=str(db_path)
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
            db_file=str(db_path)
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
        _vector_db = Milvus(
            collection=config.milvus.collection_name,
            embedder=embedder,
            uri=config.milvus.data_path
        )
    return _vector_db

