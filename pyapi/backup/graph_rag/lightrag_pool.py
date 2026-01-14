from typing import Dict, Optional
import hashlib
import json
from lightrag.llm.ollama import ollama_embed, ollama_model_complete
from lightrag.utils import EmbeddingFunc
import os
from .extended_lightrag import ExtendedLightRAG
from .sqlite_impl import SQLiteDB

async def  llm_model_none_complete(prompt, system_prompt=None, history_messages=[], **kwargs):
    return ''

class LightRAGPool:
    _instances: Dict[str, ExtendedLightRAG] = {}
    _working_dir: str = None
    sqlite_db: SQLiteDB = None
    @classmethod
    def init_pool(cls, working_dir: str):
        """Initialize the pool with a working directory."""
        cls._working_dir = working_dir
        LightRAGPool.sqlite_db = SQLiteDB({
            "db_path": os.path.join(working_dir, "sqlite.db"),
            "workspace": "default"
        })
        # Ensure lancedb directory exists
        # lancedb_path = os.path.join(working_dir, "lancedb")
        # if not os.path.exists(lancedb_path):
        #     os.makedirs(lancedb_path)
    
    @staticmethod
    def _get_instance_key(params: dict) -> str:
        """Generate a unique key for the instance based on its parameters."""
        # Sort the params to ensure consistent key generation
        sorted_params = dict(sorted(params.items()))
        # Convert to JSON string and hash it
        params_str = json.dumps(sorted_params, sort_keys=True)
        return hashlib.md5(params_str.encode()).hexdigest()
    
    @classmethod
    def get_instance(cls, 
                    llm_model_name: str = "gemma2:2b",
                    llm_model_max_async: int = 4,
                    llm_model_max_token_size: int = 32768,
                    llm_model_host: str = "http://localhost:11434",
                    llm_model_num_ctx: int = 32768,
                    llm_model_keep_alive: str = "30m",
                    embedding_dim: int = 768,
                    embedding_max_token_size: int = 8192,
                    embedding_model: str = "nomic-embed-text") -> ExtendedLightRAG:
        """
        Get or create a ExtendedLightRAG instance with the specified parameters.
        If an instance with the same parameters already exists, return that instance.
        Otherwise, create a new instance.
        """
        if cls._working_dir is None:
            raise ValueError("LightRAGPool has not been initialized. Call init_pool first.")
            
        # Create a params dictionary for key generation
        params = {
            "working_dir": cls._working_dir,
            "llm_model_name": llm_model_name,
            "llm_model_max_async": llm_model_max_async,
            "llm_model_max_token_size": llm_model_max_token_size,
            "llm_model_host": llm_model_host,
            "llm_model_num_ctx": llm_model_num_ctx,
            "llm_model_keep_alive": llm_model_keep_alive,
            "embedding_dim": embedding_dim,
            "embedding_max_token_size": embedding_max_token_size,
            "embedding_model": embedding_model
        }
        
        instance_key = cls._get_instance_key(params)
        # @Warning: 如果共享实例，数据存在实例上，不是及时读取，导致数据不一致
        if instance_key not in cls._instances:
            # Create embedding function
            embedding_func = EmbeddingFunc(
                embedding_dim=embedding_dim,
                max_token_size=embedding_max_token_size,
                func=lambda texts: ollama_embed(
                    texts, 
                    embed_model=embedding_model, 
                    host=llm_model_host
                ),
            )
            
            # Create new instance with the specified parameters
            cls._instances[instance_key] = ExtendedLightRAG(
                working_dir=cls._working_dir,
                llm_model_func=ollama_model_complete,
                llm_model_name=llm_model_name,
                llm_model_max_async=llm_model_max_async,
                llm_model_max_token_size=llm_model_max_token_size,
                llm_model_kwargs={
                    "host": llm_model_host,
                    "options": {"num_ctx": llm_model_num_ctx},
                    "keep_alive": llm_model_keep_alive
                },
                embedding_func=embedding_func,
                vector_storage= 'MilvusVectorDBStoragee',
                doc_status_storage= 'SQLiteDocStatusStorage',
                kv_storage= 'SQLiteKVStorage',
 
            
               
            )
            cls._instances[instance_key].doc_status.db = LightRAGPool.sqlite_db
            cls._instances[instance_key].full_docs.db = LightRAGPool.sqlite_db
            cls._instances[instance_key].text_chunks.db = LightRAGPool.sqlite_db
            cls._instances[instance_key].llm_response_cache.db = LightRAGPool.sqlite_db
            cls._instances[instance_key].key_string_value_json_storage_cls.db = LightRAGPool.sqlite_db

        
        return cls._instances[instance_key]
    
    @classmethod
    def clear_instances(cls):
        """Clear all instances from the pool."""
        cls._instances.clear()

    @classmethod
    def create_new_instance(cls, 
                    llm_model_name: str = "gemma2:2b",
                    llm_model_max_async: int = 4,
                    llm_model_max_token_size: int = 32768,
                    llm_model_host: str = "http://localhost:11434",
                    llm_model_num_ctx: int = 32768,
                    llm_model_keep_alive: str = "30m",
                    embedding_dim: int = 768,
                    embedding_max_token_size: int = 8192,
                    embedding_model: str = "nomic-embed-text") -> ExtendedLightRAG:
        """
        Create a new ExtendedLightRAG instance with the specified parameters.
        This instance will not be stored in the pool.
        """
        if cls._working_dir is None:
            raise ValueError("LightRAGPool has not been initialized. Call init_pool first.")
            
        # Create embedding function
        embedding_func = EmbeddingFunc(
            embedding_dim=embedding_dim,
            max_token_size=embedding_max_token_size,
            func=lambda texts: ollama_embed(
                texts, 
                embed_model=embedding_model, 
                host=llm_model_host
            ),
        )
        
        # Create and return new instance with the specified parameters
        return ExtendedLightRAG(
            working_dir=cls._working_dir,
            llm_model_func=ollama_model_complete,
            llm_model_name=llm_model_name,
            llm_model_max_async=llm_model_max_async,
            llm_model_max_token_size=llm_model_max_token_size,
            llm_model_kwargs={
                "host": llm_model_host,
                "options": {"num_ctx": llm_model_num_ctx},
                "keep_alive": llm_model_keep_alive
            },
            embedding_func=embedding_func,
            vector_storage='MilvusVectorDBStorgee',
            # doc_status_storage='SQLiteDocStatusStorage',
            # kv_storage='SQLiteKVStorage',
        ) 