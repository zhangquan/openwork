from typing import Dict, Any, Optional
from lightrag import QueryParam
from lightrag.utils import compute_mdhash_id
from .lightrag_pool import LightRAGPool
import asyncio
import networkx as nx
from lightrag.base import DocStatus, DocProcessingStatus
from .extended_lightrag import ExtendedLightRAG
from lightrag.storage import NetworkXStorage
## @Warning: linghtrag的设计限制，数据存在实例上，不是及时读取，如果如果不是共享一个实例，会导致数据不一致
## @Warning: 如果共享实例，如何临时修改配置
class GraphRAGAPI:
    def __init__(self, working_dir: str):
        """Initialize GraphRAG API.
        
        Args:
            working_dir: Working directory for storage
        """
        LightRAGPool.init_pool(working_dir)
        self.background_tasks = {}
    
    async def process_document(self, content: str, metadata: dict, doc_hash_id: str):
        """Process document in background."""
        rag = LightRAGPool.get_instance(
            llm_model_name="gemma2:2b",
            embedding_model="nomic-embed-text",
            llm_model_max_token_size=16384
        )
        
        print('process_document',  doc_hash_id)
        await rag.ainsert(content)
        doc_status = await rag.doc_status.get_by_id(doc_hash_id)
        print('Document processing completed:', doc_hash_id)
        return {
            'id': doc_hash_id,
            'status': doc_status.status,
            'metadata': doc_status.metadata
        }

    
    async def add_document(self, content: str, metadata: dict = None):
        """Add a document to the graph RAG system."""
    
        if content is None or len(content) == 0:
            return {
                'status': DocStatus.FAILED,
            }
        content = content.strip()
        doc_hash_id = compute_mdhash_id(content, prefix="doc-")
        initial_status = {
            'metadata': metadata,
            'status': 'processing'
        }

        task = asyncio.create_task(self.process_document(content, metadata, doc_hash_id))
        self.background_tasks[doc_hash_id] = task
        
        return {
            'id': doc_hash_id,
            **initial_status
        }
    
    async def reembed_document(self, content: str, metadata: dict = None):
        """Re-embed a document in the graph RAG system."""
        content = content.strip()
        doc_hash_id = compute_mdhash_id(content, prefix="doc-")
        
        try:
            await self.delete_document(doc_hash_id, force=True)
        except Exception as e:
            print(f"Error deleting document: {e}")
        result = await self.add_document(content, metadata)
        print('reembed_document result', result)
        return result
        
 
    async def query(
        self,
        query: str,
        model: str = "gemma2:2b",
        mode: str = "naive",
        embedding_model: str = "nomic-embed-text",
        top_k: int = 3,
        stream: bool = False
    ):
        """Query the graph RAG system."""
        rag = LightRAGPool.get_instance(
            llm_model_name=model,
            llm_model_max_token_size=32768,
            embedding_model=embedding_model
        )
        await self.reload_graph_data(rag)
        print('query', query, mode, top_k, stream)
        result = await rag.aquery(
            query,
            param=QueryParam(mode=mode, top_k=top_k, stream=stream, only_need_context=True)
        )
        return result
    
    async def get_document(self, doc_hash_id: str):
        """Get a document from the graph RAG system."""
        rag = LightRAGPool.get_instance(
            llm_model_name="gemma2:2b",
            embedding_model="nomic-embed-text"
        )
        return await rag.aget_document(doc_hash_id)
    
    async def delete_document(self, doc_hash_id: str, force: bool = False):    
        """Delete a document from the graph RAG system."""
        # 创建新的实例，获取最新数据，避免数据不一致
        rag = LightRAGPool.get_instance(
            llm_model_name="gemma2:2b",
            embedding_model="nomic-embed-text"
        )
        await self.reload_graph_data(rag)
        await rag.adelete_by_doc_id(doc_hash_id)
        return await self.get_doc_status(doc_hash_id)
    
    
    async def get_graph_data(self):
        """Get graph data from the graph RAG system."""
        rag = LightRAGPool.get_instance(
            llm_model_name="gemma2:2b",
            embedding_model="nomic-embed-text"
        )
        preloaded_graph =await self.reload_graph_data(rag)

        return nx.node_link_data(preloaded_graph)
    
    async def get_chunk_and_doc(self, chunk_id: str):
        """Get chunk and document information."""
        rag = LightRAGPool.get_instance(
            llm_model_name="gemma2:2b",
            embedding_model="nomic-embed-text"
        )
        chunk = await rag.text_chunks.get_by_id(chunk_id)
        if not chunk:
            raise ValueError('Chunk not found')
            
        full_doc_hash_id = chunk.get('full_doc_id')
        if not full_doc_hash_id:
            return None
            
        doc_status = await rag.doc_status.get_by_id(full_doc_hash_id)
        if not doc_status:
            raise ValueError('Document not found')
            
        return {
            **doc_status,
            'status': doc_status.get('status')
        }
    
    async def get_doc_status(self, hash_id: str):
        """Get document status."""
        rag = LightRAGPool.get_instance(
            llm_model_name="gemma2:2b",
            embedding_model="nomic-embed-text"
        )
        doc_status = await rag.doc_status.get_by_id(hash_id)
        if doc_status:
            return {
                'id': hash_id,
                'status': doc_status.status,
            }
        else:
            return {
                'id': hash_id,
                'status': DocStatus.FAILED,
            }
        
    async def reload_graph_data(self, rag: ExtendedLightRAG):
        """Reload graph data from the database."""
        ## NetworkXStorage 是 lightrag 的存储类，需要重载
        preloaded_graph = NetworkXStorage.load_nx_graph(rag.chunk_entity_relation_graph._graphml_xml_file)
        return preloaded_graph or nx.Graph()
