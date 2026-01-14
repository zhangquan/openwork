from lib.grpc_server import RPCServer
from service.chat_service import ChatService
from service.session_service import SessionService
from service.document_service import DocumentService
from service.plan_service import PlanService
import os
import asyncio
from typing import Dict, Any, Optional, List

# Initialize storage paths
current_dir = os.getcwd()
STORAGE_DIR = os.path.normpath(os.path.join(current_dir, "./storage"))
os.makedirs(STORAGE_DIR, exist_ok=True)

class AgenticRagRPC:
    def __init__(self):
        self.chat_service = ChatService()
        self.session_service = SessionService()
        self.document_service = DocumentService()
        self.plan_service = PlanService()
        # 存储活跃的 agent 实例
        self.active_agents = {}

    # Chat methods
    def stream(self, message: str, user_id: str, session_id: Optional[str] = None, 
                  model_id: str = "qwen:qwen-max", embedder_id: str = "qwen:multimodal-embedding-v1", config: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        # 创建 agent 并存储它
        agent = self.chat_service.get_agent(
            model_id=model_id,
            embedder_id=embedder_id,
            user_id=user_id,
            session_id=session_id,
            config=config
        )
        
        # 存储 agent 实例，以便可以取消它
        agent_key = f"{user_id}:{session_id or 'default'}"
        self.active_agents[agent_key] = agent
        
        return self.chat_service.stream(
            message=message,
            user_id=user_id,
            session_id=session_id,
            model_id=model_id,
            embedder_id=embedder_id,
            config=config
        )
    
    # 取消任务方法
    def cancel_task(self, user_id: str, session_id: Optional[str] = None) -> Dict[str, Any]:
        """取消用户的当前任务
        
        Args:
            user_id: 用户ID
            session_id: 会话ID（可选）
            
        Returns:
            Dict[str, Any]: 包含操作结果的字典
        """
        agent_key = f"{user_id}:{session_id or 'default'}"
        
        if agent_key in self.active_agents:
            agent = self.active_agents[agent_key]
            # 如果是 TaskPlannerAgent 类型，调用其 cancel 方法
            if hasattr(agent, 'cancel') and callable(agent.cancel):
                success = agent.cancel()
                # 从活跃 agent 列表中移除
                del self.active_agents[agent_key]
                return {
                    "success": success,
                    "message": "Task cancelled successfully"
                }
            else:
                return {
                    "success": False,
                    "message": "Agent does not support cancellation"
                }
        else:
            return {
                "success": False,
                "message": "No active task found for this user/session"
            }

    async def get_chat_history(self, user_id: str, session_id: Optional[str] = None, limit: int = 50) -> List[Dict[str, Any]]:
        return await self.chat_service.get_chat_history(
            user_id=user_id,
            session_id=session_id,
            limit=limit
        )

    # Session methods
    async def create_session(self, user_id: str) -> str:
        return await self.session_service.create_session(user_id)

    async def get_session(self, session_id: str) -> Optional[dict]:
        return await self.session_service.get_session(session_id)

    async def delete_session(self, session_id: str) -> bool:
        return await self.session_service.delete_session(session_id)

    async def list_sessions(self, user_id: str) -> List[Dict[str, Any]]:
        return await self.session_service.list_sessions(user_id)

    async def rename_session(self, session_id: str, new_name: str) -> bool:
        return await self.session_service.rename_session(session_id, new_name)

    # Document methods
    async def add_document(
        self,
        content: str,
        meta_data: Dict[str, Any] = {},
        user_id: str = "admin",
        doc_type: str = "text",
        embedder_id: str = "alibaba:multimodal-embedding-v1",
    ) -> str:
        print(content,meta_data,user_id,doc_type,embedder_id)
        return await self.document_service.add_document(
            content=content,
            meta_data=meta_data,
            user_id=user_id,
            doc_type=doc_type,
            embedder_id=embedder_id
        )


    def delete_document(self, doc_id: str) -> bool:
        return  self.document_service.delete_document(doc_id)

    async def clear_knowledge_base(self, user_id: str) -> bool:
        return await self.document_service.clear_knowledge_base(user_id)
    
    def exists_document(self, doc_id: str) -> bool:
        return  self.document_service.exists_document(doc_id)

    async def update_document(
        self,
        content: str,
        meta_data: Dict[str, Any] = {},
        user_id: str = "admin",
        doc_type: str = "text",
        embedder_id: str = "alibaba:multimodal-embedding-v1",
    ) -> str:
        return await self.document_service.update_document(
            content=content,
            meta_data=meta_data,
            user_id=user_id,
            doc_type=doc_type,
            embedder_id=embedder_id

        )
    async def search_documents(self, query: str, user_id: str = "admin", limit: int = 5, embedder_id: str = "alibaba:multimodal-embedding-v1", filter_expr: Optional[str] = None, min_score: float = 0.0) -> List[Dict[str, Any]]:
        return await self.document_service.search_documents(query, user_id, limit, embedder_id, filter_expr, min_score)

    # Plan methods
    async def create_plan(self, task: str, user_id: str, agent_type: str = "agentic_rag", 
                         model_id: str = "alibaba:qwen-max", max_steps: int = 10, 
                         auto_execute: bool = False) -> Dict[str, Any]:
        return await self.plan_service.create_plan(
            task=task,
            user_id=user_id,
            agent_type=agent_type,
            model_id=model_id,
            max_steps=max_steps,
            auto_execute=auto_execute
        )

async def run_rpc_server():
    api = AgenticRagRPC()
    server = RPCServer()

    # Chat methods
    @server.method("/chat/stream", is_stream=True)
    async def stream(*args, **kwargs):
        async for chunk in api.stream(*args, **kwargs):
            yield chunk

    @server.method("/chat/history")
    async def get_chat_history(*args, **kwargs):
        return await api.get_chat_history(*args, **kwargs)

    # Session methods
    @server.method("/session/create")
    async def create_session(*args, **kwargs):
        return await api.create_session(*args, **kwargs)

    @server.method("/session/get")
    async def get_session(*args, **kwargs):
        return await api.get_session(*args, **kwargs)

    @server.method("/session/delete")
    async def delete_session(*args, **kwargs):
        return await api.delete_session(*args, **kwargs)

    @server.method("/session/list")
    async def list_sessions(*args, **kwargs):
        return await api.list_sessions(*args, **kwargs)

    @server.method("/session/rename")
    async def rename_session(*args, **kwargs):
        return await api.rename_session(*args, **kwargs)

    # Document methods
    @server.method("/document/add")
    async def add_document(*args, **kwargs):
        return await api.add_document(*args, **kwargs)

    @server.method("/document/get")
    async def get_document(*args, **kwargs):
        return await api.get_document(*args, **kwargs)

    @server.method("/document/search")
    async def search_documents(*args, **kwargs):
        return await api.search_documents(*args, **kwargs)

    @server.method("/document/delete")
    def delete_document(*args, **kwargs):
        return  api.delete_document(*args, **kwargs)

    @server.method("/document/clear")
    async def clear_knowledge_base(*args, **kwargs):
        return await api.clear_knowledge_base(*args, **kwargs)

    @server.method("/document/exists")
    def exists_document(*args, **kwargs):
        return  api.exists_document(*args, **kwargs)

    @server.method("/document/update")
    async def update_document(*args, **kwargs):
        return await api.update_document(*args, **kwargs)

    # Register plan methods
    @server.method("/plan/create")
    async def create_plan(*args, **kwargs):
        return await api.create_plan(*args, **kwargs)

    # 添加取消任务的方法
    @server.method("/chat/cancel")
    def cancel_task(*args, **kwargs):
        return api.cancel_task(*args, **kwargs)

    # Start server
    print("Starting Agentic RAG gRPC server...")
    await server.serve()

