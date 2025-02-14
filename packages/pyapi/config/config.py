import os
from pathlib import Path
from typing import Dict, Any
from dataclasses import dataclass, field

@dataclass
class SQLiteConfig:
    database_path: str = "data/sqlite/kg.db"
    memory_table: str = "agent_memory"
    session_table: str = "agent_sessions"
    
@dataclass
class MilvusConfig:
    host: str = "localhost"
    port: int = 19530
    collection_name: str = "embeddings"
    dim: int = 1536  # Default dimension for embeddings
    local_storage: bool = True
    data_path: str = "data/milvus"  # Local storage path for Milvus data
    
@dataclass
class Config:
    # Base paths
    BASE_DIR: Path = Path(__file__).parent
    DATA_DIR: Path = BASE_DIR / "data"
    
    # Database configurations
    sqlite: SQLiteConfig = field(default_factory=SQLiteConfig)
    milvus: MilvusConfig = field(default_factory=MilvusConfig)
    
    # Model configurations
    model_cache_dir: str = str(DATA_DIR / "model_cache")
    
    # API configurations
    api_host: str = "0.0.0.0"
    api_port: int = 8000
    
    def __post_init__(self):
        # Ensure data directories exist
        self.DATA_DIR.mkdir(exist_ok=True)
        (self.DATA_DIR / "sqlite").mkdir(exist_ok=True)
        Path(self.model_cache_dir).mkdir(exist_ok=True)
        
        # Load environment variables if they exist
        if db_path := os.getenv("SQLITE_DB_PATH"):
            self.sqlite.database_path = db_path
        if milvus_host := os.getenv("MILVUS_HOST"):
            self.milvus.host = milvus_host
        if milvus_port := os.getenv("MILVUS_PORT"):
            self.milvus.port = int(milvus_port)

    def to_dict(self) -> Dict[str, Any]:
        """Convert config to dictionary format"""
        return {
            "sqlite": {
                "database_path": self.sqlite.database_path
            },
            "milvus": {
                "host": self.milvus.host,
                "port": self.milvus.port,
                "collection_name": self.milvus.collection_name,
                "dim": self.milvus.dim,
                "local_storage": self.milvus.local_storage,
                "data_path": self.milvus.data_path
            },
            "model_cache_dir": self.model_cache_dir,
            "api_host": self.api_host,
            "api_port": self.api_port
        }

# Create a global config instance
config = Config() 