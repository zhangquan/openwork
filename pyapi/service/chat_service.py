from typing import Optional, List, Dict, Any
# from agent.agentic_rag import get_agentic_rag_agent
# from agent.deep_research import get_agentic_rag_agent
# from agent.task_planner_agent import get_task_planner_agent
from agent.agent_factory import get_agent_by_config
from agno.agent.agent import Agent, RunResponse
from agno.reasoning.step import ReasoningStep,ReasoningSteps
from agno.utils.pprint import pprint_run_response
from typing import Iterator, AsyncIterator
from db.factory import get_session_db


def get_chat_agent(model_id: str, embedder_id: str, user_id: str, session_id: Optional[str] = None, config: Optional[Dict[str, Any]] = None):
    agent_type = config.get('agent', 'chat')
    return get_agent_by_config(
        agent_type=agent_type,
        model_id=model_id,
        embedder_id=embedder_id,
        user_id=user_id,
        session_id=session_id,
        config=config
    )
        

class ChatService:
    def __init__(self):
        pass

    def get_agent(
        self,
        model_id: str,
        embedder_id: str,
        user_id: str,
        session_id: Optional[str] = None,
        config: Optional[Dict[str, Any]] = None
    ) -> Agent:
        """获取聊天 agent 实例。
        
        Args:
            model_id: 模型 ID
            embedder_id: 嵌入模型 ID
            user_id: 用户 ID
            session_id: 会话 ID（可选）
            config: 配置（可选）
            
        Returns:
            Agent: Agent 实例
        """
        return get_chat_agent(
            model_id=model_id,
            embedder_id=embedder_id,
            user_id=user_id,


            session_id=session_id,
            config=config
        )

    def chat(
        self,
        message: str,
        user_id: str,
        session_id: Optional[str] = None,
        model_id: str = "qwen:qwen-max",
        embedder_id: str = "qwen:multimodal-embedding-v1",
    ) -> Dict[str, Any]:
        """Get a response from the chat agent.
        
        Args:
            message: The user's message
            user_id: The ID of the user
            session_id: Optional session ID for conversation continuity
            model_id: The model ID to use
            embedder_id: The embedder ID to use
            
        Returns:
            Dict containing the response and any additional metadata
        """
        agent = get_chat_agent(
            model_id=model_id,
            embedder_id=embedder_id,
            user_id=user_id,
            session_id=session_id,
        )
        
        response:RunResponse =  agent.run(message)
        
        return {
            "content": response.content,
            "content_type": response.content_type,
            "event": response.event,
            # "messages": response.messages,
            "metrics": response.metrics,
            "model": response.model,
            "run_id": response.run_id,
            "agent_id": response.agent_id,

        }
    
    async def stream(
        self,
        message: str,
        user_id: str,
        session_id: Optional[str] = None,
        model_id: str = "qwen:qwen-max",
        embedder_id: str = "qwen:multimodal-embedding-v1",
        config: Optional[Dict[str, Any]] = None
    ) -> AsyncIterator[Dict[str, Any]]:
        """Get a streaming response from the chat agent.
        
        Args:
            message: The user's message
            user_id: The ID of the user
            session_id: Optional session ID for conversation continuity
            model_id: The model ID to use
            embedder_id: The embedder ID to use
            config: The config to use
        Returns:
            AsyncIterator of response chunks
            
        Raises:
            Exception: If there is an error during streaming
        """

        print('streaming', message, user_id, session_id, model_id, embedder_id, config)
        try:


            agent = get_chat_agent(
                model_id=model_id,
                embedder_id=embedder_id,
                user_id=user_id,
                session_id=session_id,
                config=config
            )
       
            response_stream = agent.run(message, stream=True)

            for chunk in response_stream:
                content = chunk.content
                # todo 
               
                yield {
                    "content": content,
                    "content_type": chunk.content_type,
                    "event": chunk.event,
                    # "messages": chunk.messages,
                    "metrics": chunk.metrics,
                    "model": chunk.model,
                    "run_id": chunk.run_id,
                    "agent_id": chunk.agent_id,
                    'session_id': chunk.session_id,
                }
        except Exception as e:
            # Yield an error message that can be handled by the client
            print('error', e)
            yield {
                "content": f"Error during streaming: {str(e)}",
                "content_type": "error",
                "event": "error",
                "messages": [],
                "metrics": {},
                "model": model_id,
                "run_id": None,
                "agent_id": None,
                "session_id": session_id,
            }
            # Re-raise the exception for proper error handling upstream
            raise

    async def get_chat_history(
        self,
        user_id: str,
        session_id: Optional[str] = None,
        limit: int = 50
    ) -> List[Dict[str, Any]]:
        """Get chat history for a user/session.
        
        Args:
            user_id: The ID of the user
            session_id: Optional session ID to filter by
            limit: Maximum number of messages to return
            
        Returns:
            List of chat messages with metadata
        """
        
        messages = []
        session_db = get_session_db()
        history = session_db.read(session_id=session_id, user_id=user_id)
        if history is None:
            return messages
        runs = history.memory.get('runs', [])
        
        # Debug print to see structure
     
       
        for run in runs:
            # Add user message
            messages.append({
                "role": "user",
                "content": run.get("message", {}).get("content", "")
            })
            # Add assistant response
            messages.append({
                "role": "assistant",
                "content": run.get("response", {}).get("content", "")
            })
        
        return messages