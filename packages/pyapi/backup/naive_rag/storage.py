from typing import List, Dict, Any, Optional
import os
import json
from datetime import datetime
import lancedb
import pyarrow as pa

class DocumentStore:
    """Document storage implementation using LanceDB."""
    
    def __init__(self, working_dir: str, embedding_dim: int):
        """Initialize document store.
        
        Args:
            working_dir: Directory for storage
            embedding_dim: Dimension of text embeddings
        """
        self.db = lancedb.connect(os.path.join(working_dir, "lancedb"))
        self.chunks_table_name = "text_chunks"
        self.docs_table_name = "documents"
        
        # Initialize tables
        self._init_tables(embedding_dim)
        
        # Cache for document status
        self._doc_status_cache = {}
    
    def _init_tables(self, embedding_dim: int):
        """Initialize database tables."""
        # Text chunks table schema
        chunks_schema = pa.schema([
            ("id", pa.string()),
            ("doc_id", pa.string()),
            ("content", pa.string()),
            ("vector", pa.list_(pa.float32(), embedding_dim)),
            ("chunk_index", pa.int32()),
            ("metadata", pa.string())  # JSON string for flexible metadata
        ])
        
        # Documents table schema
        docs_schema = pa.schema([
            ("id", pa.string()),
            ("title", pa.string()),
            ("status", pa.string()),
            ("created_at", pa.string()),
            ("updated_at", pa.string()),
            ("metadata", pa.string()),  # JSON string for flexible metadata
            ("error", pa.string())
        ])
        
        # Create tables if they don't exist
        if self.chunks_table_name not in self.db.table_names():
            self.db.create_table(self.chunks_table_name, schema=chunks_schema)
        if self.docs_table_name not in self.db.table_names():
            self.db.create_table(self.docs_table_name, schema=docs_schema)
        
        # Get table references
        self.chunks_table = self.db.open_table(self.chunks_table_name)
        
        self.docs_table = self.db.open_table(self.docs_table_name)
        self.docs_table.create_fts_index("id", use_tantivy=False, replace=True)
    
    async def add_chunks(self, chunks: List[Dict[str, Any]]):
        """Add text chunks to storage.
        
        Args:
            chunks: List of chunk records with embeddings
        """
        self.chunks_table.add(chunks)
    
    async def search_chunks(
        self,
        query_vector: List[float],
        top_k: int = 3,
        filter_: Optional[Dict] = None,
        metric: str = "cosine",  # 相似度计算方法
        min_score: float = 0.0,  # 最小相似度阈值
        rerank: bool = False,    # 是否重排序
        dedup: bool = False,     # 是否去重
        dedup_threshold: float = 0.95,  # 去重相似度阈值
        aggregate_by_doc: bool = False,  # 是否按文档聚合
        max_chunks_per_doc: int = 3,    # 每个文档最大块数
    ) -> List[Dict[str, Any]]:
        """Search for relevant chunks.
        
        Args:
            query_vector: Query embedding vector
            top_k: Number of results to return
            filter_: Optional metadata filter
            metric: Similarity metric ('cosine', 'l2', 'dot')
            min_score: Minimum similarity score threshold
            rerank: Whether to rerank results by content similarity
            dedup: Whether to remove near-duplicate chunks
            dedup_threshold: Similarity threshold for deduplication
            aggregate_by_doc: Whether to aggregate chunks by document
            max_chunks_per_doc: Maximum chunks to return per document
            
        Returns:
            List of relevant chunks with scores
        """
        # Prepare query with similarity metric
        query = self.chunks_table.search(
            query_vector,
            metric=metric,
            nprobes=10,  # 增加探测数以提高召回率
            refine_factor=10  # 精确化因子
        )
        
        # Apply filter if provided
        if filter_:
            filter_conditions = []
            for key, value in filter_.items():
                if isinstance(value, (list, tuple)):
                    # 支持 IN 查询
                    values_str = ", ".join([f"'{v}'" for v in value])
                    filter_conditions.append(f"json_extract(metadata, '$.{key}') IN ({values_str})")
                elif isinstance(value, dict):
                    # 支持范围查询
                    for op, val in value.items():
                        filter_conditions.append(f"json_extract(metadata, '$.{key}') {op} '{val}'")
                else:
                    filter_conditions.append(f"metadata LIKE '%\"{key}\": \"{value}\"%'")
            if filter_conditions:
                query = query.where(" AND ".join(filter_conditions))
        
        # Get initial results
        results = query.limit(top_k * 2 if rerank or dedup else top_k).to_list()  # 获取更多结果用于重排序或去重
        
        # Format results
        formatted_results = []
        for result in results:
            score = float(result["_distance"])
            # 根据不同的相似度度量方式调整分数
            if metric == "l2":
                score = 1 / (1 + score)  # 转换 L2 距离为相似度分数
            elif metric == "cosine":
                score = 1 - score  # 转换余弦距离为相似度分数
            
            if score < min_score:
                continue
                
            formatted_result = {
                "id": result["id"],
                "doc_id": result["doc_id"],
                "content": result["content"],
                "score": score,
                "chunk_index": result["chunk_index"],
                "metadata": json.loads(result["metadata"])
            }
            formatted_results.append(formatted_result)
        
        # 去重
        if dedup:
            deduped_results = []
            for r1 in formatted_results:
                is_duplicate = False
                for r2 in deduped_results:
                    if (r1["doc_id"] == r2["doc_id"] and 
                        abs(r1["score"] - r2["score"]) < dedup_threshold):
                        is_duplicate = True
                        break
                if not is_duplicate:
                    deduped_results.append(r1)
            formatted_results = deduped_results
        
        # 按文档聚合
        if aggregate_by_doc:
            doc_chunks = {}
            for result in formatted_results:
                doc_id = result["doc_id"]
                if doc_id not in doc_chunks:
                    doc_chunks[doc_id] = []
                if len(doc_chunks[doc_id]) < max_chunks_per_doc:
                    doc_chunks[doc_id].append(result)
            
            # 重新组织结果
            formatted_results = []
            for chunks in doc_chunks.values():
                formatted_results.extend(sorted(chunks, key=lambda x: x["score"], reverse=True))
        
        # 重排序（可以基于更复杂的规则）
        if rerank:
            formatted_results.sort(key=lambda x: (
                x["score"],  # 首先按相似度排序
                -x["chunk_index"],  # 其次按块索引排序（优先选择文档前面的块）
                len(x["content"])  # 最后按内容长度排序（优先选择更长的块）
            ), reverse=True)
        
        return formatted_results[:top_k]
    
    async def update_doc_status(
        self,
        doc_id: str,
        status: str,
        metadata: Optional[Dict] = None,
        error: Optional[str] = None
    ):
        """Update document status.
        
        Args:
            doc_id: Document ID
            status: Document status
            metadata: Optional metadata
            error: Optional error message
        """
        now = datetime.utcnow().isoformat()
        record = {
            "id": doc_id,
            "status": status,
            "updated_at": now,
            "metadata": json.dumps(metadata or {}),
            "error": error or ""
        }
        
        # Update if exists, insert if not
        existing = self.docs_table.search(f"id = '{doc_id}'").to_list()
        if existing:
            self.docs_table.delete(f"id = '{doc_id}'")
            record["created_at"] = existing[0]["created_at"]
        else:
            record["created_at"] = now
        
        self.docs_table.add([record])
        self._doc_status_cache[doc_id] = record
    
    async def get_doc_status(self, doc_id: str) -> Optional[Dict[str, Any]]:
        """Get document status.
        
        Args:
            doc_id: Document ID
            
        Returns:
            Document status or None if not found
        """
        # Try cache first
        if doc_id in self._doc_status_cache:
            return self._doc_status_cache[doc_id]
        
        print(f"get_doc_status: {doc_id}")
        # Query database
        try:
            results = self.docs_table.search().where(f"id = '{doc_id}'").to_arrow()
            print(f"results: {results}")
        except Exception as e:
            print(f"Error querying database: {e}")
            return None
        if not results:
            return None

        
        doc_status = results[0]
        self._doc_status_cache[doc_id] = doc_status
        return doc_status
    
    async def list_documents(self, exclude_deleted: bool = True) -> List[Dict[str, Any]]:
        """List all documents.
        
        Args:
            exclude_deleted: Whether to exclude deleted documents
            
        Returns:
            List of documents with their status
        """
        # Prepare query
        query = self.docs_table
        if exclude_deleted:
            query = query.search("status != 'deleted'")
        
        # Get results
        results = query.to_list()
        
        # Format results
        documents = []
        for doc in results:
            formatted_doc = {
                "id": doc["id"],
                "status": doc["status"],
                "created_at": doc["created_at"],
                "updated_at": doc["updated_at"],
                "metadata": json.loads(doc["metadata"])
            }
            if doc["error"]:
                formatted_doc["error"] = doc["error"]
            documents.append(formatted_doc)
        
        return documents
    
    async def delete_document(self, doc_id: str):
        """Delete document and its chunks.
        
        Args:
            doc_id: Document ID to delete
        """
        # Delete chunks
        self.chunks_table.delete(f"doc_id = '{doc_id}'")
        
        # Delete document status
        self.docs_table.delete(f"id = '{doc_id}'")
        
        # Clear cache
        if doc_id in self._doc_status_cache:
            del self._doc_status_cache[doc_id]
    
    async def get_doc_chunks(self, doc_id: str) -> List[Dict[str, Any]]:
        """Get all chunks for a document.
        
        Args:
            doc_id: Document ID
            
        Returns:
            List of chunk records
        """
        results = self.chunks_table.search(f"doc_id = '{doc_id}'").to_list()
        return results
    
    async def update_chunks(self, chunks: List[Dict[str, Any]]):
        """Update existing chunks with new data.
        
        Args:
            chunks: List of chunk records to update
        """
        for chunk in chunks:
            # Delete existing chunk
            self.chunks_table.delete(f"id = '{chunk['id']}'")
            # Add updated chunk
            self.chunks_table.add([chunk]) 