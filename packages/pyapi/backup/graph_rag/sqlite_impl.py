import asyncio
import json
import os
import sqlite3
import time
from dataclasses import dataclass
from typing import Union, List, Dict, Set, Any

from lightrag.base import BaseKVStorage, DocStatusStorage, DocStatus, DocProcessingStatus
from lightrag.utils import logger

NAMESPACE_TABLE_MAP = {
    "full_docs": "LIGHTRAG_DOC_FULL",
    "text_chunks": "LIGHTRAG_DOC_CHUNKS", 
    "doc_status": "LIGHTRAG_DOC_STATUS",
    "llm_response_cache": "LIGHTRAG_LLM_CACHE",
}

TABLES = {
    "LIGHTRAG_DOC_FULL": {
        "ddl": """CREATE TABLE IF NOT EXISTS LIGHTRAG_DOC_FULL (
                    id TEXT,
                    workspace TEXT,
                    doc_name TEXT,
                    content TEXT,
                    meta TEXT,
                    create_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    update_time TIMESTAMP,
                    PRIMARY KEY (workspace, id)
                )"""
    },
    "LIGHTRAG_DOC_CHUNKS": {
        "ddl": """CREATE TABLE IF NOT EXISTS LIGHTRAG_DOC_CHUNKS (
                    id TEXT,
                    workspace TEXT,
                    full_doc_id TEXT,
                    chunk_order_index INTEGER,
                    tokens INTEGER,
                    content TEXT,
                    create_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    update_time TIMESTAMP,
                    PRIMARY KEY (workspace, id)
                )"""
    },
    "LIGHTRAG_LLM_CACHE": {
        "ddl": """CREATE TABLE IF NOT EXISTS LIGHTRAG_LLM_CACHE (
                    workspace TEXT,
                    id TEXT,
                    mode TEXT,
                    original_prompt TEXT,
                    return_value TEXT,
                    create_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    update_time TIMESTAMP,
                    PRIMARY KEY (workspace, mode, id)
                )"""
    },
    "LIGHTRAG_DOC_STATUS": {
        "ddl": """CREATE TABLE IF NOT EXISTS LIGHTRAG_DOC_STATUS (
                    workspace TEXT,
                    id TEXT,
                    content_summary TEXT,
                    content_length INTEGER,
                    chunks_count INTEGER,
                    status TEXT,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    PRIMARY KEY (workspace, id)
                )"""
    }
}

class SQLiteDB:
    def __init__(self, config, **kwargs):
        self.db_path = config.get("db_path", "storage/sqlite.db")
        print('SQLiteDB __init__', self.db_path)
        self.workspace = config.get("workspace", "default")
        self._conn = None
        self._cursor = None
        
        # Ensure directory exists
        os.makedirs(os.path.dirname(self.db_path), exist_ok=True)
        
        logger.info(f"Using SQLite database at {self.db_path}")
        self.connect()
        self.check_tables()

    def connect(self):
        """Connect to SQLite database"""
        try:
            self._conn = sqlite3.connect(self.db_path)
            self._conn.row_factory = sqlite3.Row
            self._cursor = self._conn.cursor()
            logger.info(f"Connected to SQLite database at {self.db_path}")
        except Exception as e:
            logger.error(f"Failed to connect to SQLite database: {e}")
            raise

    def check_tables(self):
        """Create tables if they don't exist"""
        for table_name, table_info in TABLES.items():
            try:
                self._cursor.execute(table_info["ddl"])
                self._conn.commit()
            except Exception as e:
                logger.error(f"Failed to create table {table_name}: {e}")
                raise

    def query(self, sql: str, params: tuple = None) -> List[sqlite3.Row]:
        """Execute a SELECT query"""
        try:
            if params:
                self._cursor.execute(sql, params)
            else:
                self._cursor.execute(sql)
            return self._cursor.fetchall()
        except Exception as e:
            logger.error(f"SQLite query error: {e}")
            print(sql)
            print(params)
            raise

    def execute(self, sql: str, params: tuple = None):
        """Execute an INSERT/UPDATE/DELETE query"""
        try:
            if params:
                self._cursor.execute(sql, params)
            else:
                self._cursor.execute(sql)
            self._conn.commit()
        except Exception as e:
            logger.error(f"SQLite execute error: {e}")
            print(sql)
            print(params)
            raise

@dataclass 
class SQLiteKVStorage(BaseKVStorage):
    db: SQLiteDB = None

    def __post_init__(self):
        self._max_batch_size = self.global_config["embedding_batch_num"]

    async def delete(self, ids: List[str]):
        """Delete documents by their IDs.
        
        Args:
            ids: List of document IDs to delete
        """
        if not ids:
            return

        table_name = NAMESPACE_TABLE_MAP.get(self.namespace)
        if not table_name:
            raise ValueError(f"Unsupported namespace: {self.namespace}")

        placeholders = ",".join("?" * len(ids))
        sql = f"""DELETE FROM {table_name}
                WHERE workspace=? AND id IN ({placeholders})"""
        params = (self.db.workspace,) + tuple(ids)
        self.db.execute(sql, params)

    async def filter(self, condition) -> Dict[str, dict]:
        """Filter documents based on a condition function.
        
        Args:
            condition: A function that takes a document and returns True/False
            
        Returns:
            Dictionary of documents that match the condition, with id as key
        """
        if self.namespace == "text_chunks":
            # Get all chunks first
            sql = """SELECT id, tokens, COALESCE(content, '') as content,
                    chunk_order_index, full_doc_id
                    FROM LIGHTRAG_DOC_CHUNKS 
                    WHERE workspace=?"""
            
            rows = self.db.query(sql, (self.db.workspace,))
            if not rows:
                return {}
                
            # Apply the filter condition
            results = {}
            for row in rows:
                doc_dict = dict(row)
                if condition(doc_dict):
                    results[doc_dict["id"]] = doc_dict
            
            return results
        else:
            raise ValueError(f"Filter not implemented for namespace: {self.namespace}")

    async def get(self, id: str) -> Union[dict, None]:
        """Alias for get_by_id."""
        return await self.get_by_id(id)

    async def get_by_id(self, id: str) -> Union[dict, None]:
        """Get doc data by id."""
        if self.namespace == "full_docs":
            sql = """SELECT id, COALESCE(content, '') as content 
                    FROM LIGHTRAG_DOC_FULL 
                    WHERE workspace=? AND id=?"""
        elif self.namespace == "text_chunks":
            sql = """SELECT id, tokens, COALESCE(content, '') as content,
                    chunk_order_index, full_doc_id
                    FROM LIGHTRAG_DOC_CHUNKS 
                    WHERE workspace=? AND id=?"""
        elif self.namespace == "llm_response_cache":
            sql = """SELECT id, original_prompt, COALESCE(return_value, '') as return,
                    mode FROM LIGHTRAG_LLM_CACHE 
                    WHERE workspace=? AND id=?"""
        else:
            raise ValueError(f"Unsupported namespace: {self.namespace}")

        rows = self.db.query(sql, (self.db.workspace, id))
        if not rows:
            return None

        if self.namespace == "llm_response_cache":
            result = {}
            for row in rows:
                result[row["id"]] = dict(row)
            return result
        else:
            return dict(rows[0])

    async def get_by_mode_and_id(self, mode: str, id: str) -> Union[dict, None]:
        """Specifically for llm_response_cache."""
        if self.namespace != "llm_response_cache":
            return None

        sql = """SELECT id, original_prompt, COALESCE(return_value, '') as return,
                mode FROM LIGHTRAG_LLM_CACHE 
                WHERE workspace=? AND mode=? AND id=?"""
        rows = self.db.query(sql, (self.db.workspace, mode, id))
        
        if not rows:
            return None

        result = {}
        for row in rows:
            result[row["id"]] = dict(row)
        return result

    async def get_by_ids(self, ids: List[str], fields=None) -> Union[List[dict], None]:
        """Get doc data by multiple ids"""
        placeholders = ",".join("?" * len(ids))
        params = (self.db.workspace,) + tuple(ids)

        if self.namespace == "full_docs":
            sql = f"""SELECT id, COALESCE(content, '') as content 
                    FROM LIGHTRAG_DOC_FULL 
                    WHERE workspace=? AND id IN ({placeholders})"""
        elif self.namespace == "text_chunks":
            sql = f"""SELECT id, tokens, COALESCE(content, '') as content,
                    chunk_order_index, full_doc_id
                    FROM LIGHTRAG_DOC_CHUNKS 
                    WHERE workspace=? AND id IN ({placeholders})"""
        elif self.namespace == "llm_response_cache":
            sql = f"""SELECT id, original_prompt, COALESCE(return_value, '') as return,
                    mode FROM LIGHTRAG_LLM_CACHE 
                    WHERE workspace=? AND id IN ({placeholders})"""
        else:
            raise ValueError(f"Unsupported namespace: {self.namespace}")

        rows = self.db.query(sql, params)
        if not rows:
            return None

        if self.namespace == "llm_response_cache":
            modes = set()
            dict_res = {}
            for row in rows:
                modes.add(row["mode"])
            for mode in modes:
                if mode not in dict_res:
                    dict_res[mode] = {}
            for row in rows:
                dict_res[row["mode"]][row["id"]] = dict(row)
            return [{k: v} for k, v in dict_res.items()]
        else:
            return [dict(row) for row in rows]

    async def filter_keys(self, keys: List[str]) -> Set[str]:
        """Filter out duplicated content"""
        placeholders = ",".join("?" * len(keys))
        sql = f"""SELECT id FROM {NAMESPACE_TABLE_MAP[self.namespace]}
                WHERE workspace=? AND id IN ({placeholders})"""
        params = (self.db.workspace,) + tuple(keys)
        
        rows = self.db.query(sql, params)
        if rows:
            exist_keys = {row["id"] for row in rows}
        else:
            exist_keys = set()
        return set(keys) - exist_keys

    async def all_keys(self) -> list[dict]:
        if self.namespace == "llm_response_cache":
            sql = "SELECT workspace, mode, id FROM LIGHTRAG_LLM_CACHE"
            rows = self.db.query(sql)
            return [dict(row) for row in rows]
        else:
            logger.error(f"all_keys is only implemented for llm_response_cache")
            return []

    async def upsert(self, data: Dict[str, dict]):
        if self.namespace == "full_docs":
            sql = """INSERT INTO LIGHTRAG_DOC_FULL (id, content, workspace)
                    VALUES (?, ?, ?)
                    ON CONFLICT (workspace, id) DO UPDATE SET
                    content=excluded.content,
                    update_time=CURRENT_TIMESTAMP"""
            for k, v in data.items():
                self.db.execute(sql, (k, v["content"], self.db.workspace))

        elif self.namespace == "text_chunks":
            sql = """INSERT INTO LIGHTRAG_DOC_CHUNKS 
                    (id, workspace, full_doc_id, chunk_order_index, tokens, content)
                    VALUES (?, ?, ?, ?, ?, ?)
                    ON CONFLICT (workspace, id) DO UPDATE SET
                    full_doc_id=excluded.full_doc_id,
                    chunk_order_index=excluded.chunk_order_index,
                    tokens=excluded.tokens,
                    content=excluded.content,
                    update_time=CURRENT_TIMESTAMP"""
            for k, v in data.items():
                self.db.execute(sql, (
                    k, 
                    self.db.workspace,
                    v["full_doc_id"],
                    v["chunk_order_index"],
                    v["tokens"],
                    v["content"]
                ))

        elif self.namespace == "llm_response_cache":
            sql = """INSERT INTO LIGHTRAG_LLM_CACHE 
                    (workspace, id, original_prompt, return_value, mode)
                    VALUES (?, ?, ?, ?, ?)
                    ON CONFLICT (workspace, mode, id) DO UPDATE SET
                    original_prompt=excluded.original_prompt,
                    return_value=excluded.return_value,
                    mode=excluded.mode,
                    update_time=CURRENT_TIMESTAMP"""
            for mode, items in data.items():
                for k, v in items.items():
                    self.db.execute(sql, (
                        self.db.workspace, k, v["original_prompt"],
                        v["return"], mode
                    ))

    async def index_done_callback(self):
        logger.info(f"{self.namespace} data has been saved to SQLite database!")

@dataclass
class SQLiteDocStatusStorage(DocStatusStorage):
    """SQLite implementation of document status storage"""
    db: SQLiteDB = None

    def __post_init__(self):
        pass
    async def get(self, id: str) -> Union[dict, None]:
        """Alias for get_by_id."""
        return await self.get_by_id(id)
    async def get_by_id(self, id: str) -> Union[DocProcessingStatus, None]:
        """Get document status by id"""
        sql = """SELECT * FROM LIGHTRAG_DOC_STATUS 
                WHERE workspace=? AND id=?"""
        print('get_by_id', sql, self.db.workspace, id)
        rows = self.db.query(sql, (self.db.workspace, id))

       
        if not rows:
            return None
            
        row = rows[0]
        print('get_by_id', rows)
        print('get_by_id', row["status"])
        return DocProcessingStatus(
            content_summary=row["content_summary"],
            content_length=row["content_length"],
            status=row["status"],
            created_at=row["created_at"],
            updated_at=row["updated_at"],
            chunks_count=row["chunks_count"]
        )

    async def filter_keys(self, data: list[str]) -> set[str]:
        """Return keys that don't exist in storage"""
        placeholders = ",".join("?" * len(data))
        sql = f"""SELECT id FROM LIGHTRAG_DOC_STATUS 
                WHERE workspace=? AND id IN ({placeholders})"""
        params = (self.db.workspace,) + tuple(data)
        
        rows = self.db.query(sql, params)
        if rows:
            existed = {row["id"] for row in rows}
            return set(data) - existed
        return set(data)

    async def get_status_counts(self) -> Dict[str, int]:
        """Get counts of documents in each status"""
        sql = """SELECT status, COUNT(1) as count
                FROM LIGHTRAG_DOC_STATUS
                WHERE workspace=?
                GROUP BY status"""
        
        rows = self.db.query(sql, (self.db.workspace,))
        return {row["status"]: row["count"] for row in rows}

    async def get_docs_by_status(self, status: DocStatus) -> Dict[str, DocProcessingStatus]:
        """Get all documents by status"""
        sql = """SELECT * FROM LIGHTRAG_DOC_STATUS 
                WHERE workspace=? AND status=?"""
        
        rows = self.db.query(sql, (self.db.workspace, status))
        return {
            row["id"]: DocProcessingStatus(
                content_summary=row["content_summary"],
                content_length=row["content_length"],
                status=row["status"],
                created_at=row["created_at"],
                updated_at=row["updated_at"],
                chunks_count=row["chunks_count"]
            ) for row in rows
        }

    async def get_failed_docs(self) -> Dict[str, DocProcessingStatus]:
        """Get all failed documents"""
        return await self.get_docs_by_status(DocStatus.FAILED)

    async def get_pending_docs(self) -> Dict[str, DocProcessingStatus]:
        """Get all pending documents"""
        return await self.get_docs_by_status(DocStatus.PENDING)

    async def delete(self, doc_ids: List[str]):
        print('SQLiteDocStatusStorage', doc_ids)
        """Delete document status records by their IDs"""
        if not doc_ids:
            return
       
        placeholders = ",".join("?" * len(doc_ids))
        sql = f"""DELETE FROM LIGHTRAG_DOC_STATUS 
                WHERE workspace=? AND id IN ({placeholders})"""
        params = (self.db.workspace,) + tuple(doc_ids)
        self.db.execute(sql, params)

    async def upsert(self, data: Dict[str, DocProcessingStatus]):
        """Update or insert document status.
        
        Args:
            data: Dictionary mapping document IDs to their DocProcessingStatus
                 Example: {
                    "doc_id": DocProcessingStatus(
                        content_summary="summary",
                        content_length=100,
                        chunks_count=5,
                        status="COMPLETED"
                    )
                 }
        
        Returns:
            The input data dictionary
        
        Raises:
            ValueError: If required fields are missing
        """
        sql = """INSERT INTO LIGHTRAG_DOC_STATUS
                (workspace, id, content_summary, content_length, chunks_count, status)
                VALUES (?, ?, ?, ?, ?, ?)
                ON CONFLICT (workspace, id) DO UPDATE SET
                content_summary=excluded.content_summary,
                content_length=excluded.content_length,
                chunks_count=excluded.chunks_count,
                status=excluded.status,
                updated_at=CURRENT_TIMESTAMP"""

        for doc_id, doc_status in data.items():
            if not isinstance(doc_status, DocProcessingStatus):
                # Convert dict to DocProcessingStatus if needed
                if isinstance(doc_status, dict):
                    try:
                        doc_status = DocProcessingStatus(
                            content_summary=doc_status.get("content_summary", ""),
                            content_length=doc_status.get("content_length", 0),
                            chunks_count=doc_status.get("chunks_count", -1),
                            status=doc_status.get("status", DocStatus.PENDING),
                            created_at=doc_status.get("created_at", time.time()),
                            updated_at=doc_status.get("updated_at", time.time())
                        )
                    except Exception as e:
                        logger.error(f"Failed to convert dict to DocProcessingStatus for doc_id {doc_id}: {e}")
                        continue

            try:
                self.db.execute(sql, (
                    self.db.workspace,
                    doc_id,
                    doc_status.content_summary,
                    doc_status.content_length,
                    doc_status.chunks_count,
                    doc_status.status
                ))
            except Exception as e:
                logger.error(f"Failed to upsert doc_status for doc_id {doc_id}: {e}")
                continue

        return data

    async def index_done_callback(self):
        logger.info("Doc status has been saved to SQLite database!")

