import os
from pathlib import Path
from typing import Dict, Any
from dataclasses import dataclass, field

@dataclass
class SQLiteConfig:
    database_path: str = "sessions.sqlite.db"
    memory_table: str = "agent_memory"
    session_table: str = "agent_sessions"
    
@dataclass
class MilvusConfig:
    host: str = "localhost"
    port: int = 19530
    collection_name: str = "embeddings"
    dim: int = 1536  # Default dimension for embeddings
    local_storage: bool = True
    data_path: str = "vector.milvus.db"  # Local storage path for Milvus data using proper URI format
    
@dataclass
class LanceDBConfig:
    collection_name: str = "embeddings"
    dim: int = 1536  # Default dimension for embeddings
    data_path: str = "vector.lancedb.db"  # Local storage path for Milvus data using proper URI format
    

@dataclass
class Config:
    # Base paths
    BASE_DIR: Path = Path(__file__).parent.parent.parent.parent  # Changed to point to pyapi root
    DATA_DIR: Path = BASE_DIR / "storage"
    
    # Database configurations
    sqlite: SQLiteConfig = field(default_factory=SQLiteConfig)
    milvus: MilvusConfig = field(default_factory=MilvusConfig)
    lancedb: LanceDBConfig = field(default_factory=LanceDBConfig)

    # API configurations
    api_host: str = "0.0.0.0"
    api_port: int = 8000
    
    def __post_init__(self):
        # Ensure data directories exist
        self.DATA_DIR.mkdir(exist_ok=True)


    def to_dict(self) -> Dict[str, Any]:
        """Convert config to dictionary format"""
        return {
            "sqlite": {
                "database_path": self.sqlite.database_path,
                "memory_table": self.sqlite.memory_table,
                "session_table": self.sqlite.session_table
            },
            "milvus": {
                "host": self.milvus.host,
                "port": self.milvus.port,
                "collection_name": self.milvus.collection_name,
                "dim": self.milvus.dim,
                "local_storage": self.milvus.local_storage,
                "data_path": self.milvus.data_path
            },
            "lancedb": {
                "collection_name": self.lance_db.collection_name,
                "dim": self.lance_db.dim,
                "data_path": self.lance_db.data_path
            },
            "api_host": self.api_host,
            "api_port": self.api_port
        }

# Create a global config instance
config = Config() 