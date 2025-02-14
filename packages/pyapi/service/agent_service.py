"""Agent management service.

This service handles all agent-related operations including:
- Agent lifecycle management
- Agent configuration
- Chat interaction handling
- Knowledge base management
"""

from typing import Dict, List, Optional, Any
from datetime import datetime, timedelta
import uuid

from agno.agent import Agent
from agno.document import Document

from agent.agentic_rag import get_agentic_rag_agent
from service.exceptions import AgentNotFoundError, AgentOperationError

class AgentService:
    """Service for managing AI agents and their sessions.
    
    This service provides a centralized way to manage agents, including:
    - Agent lifecycle (creation, configuration, cleanup)
    - Chat interactions and responses
    - Knowledge base management
    - Session handling
    """
    
    def __init__(self):
        """Initialize the agent service."""
        self.agent_instances: Dict[str, Agent] = {}
        self._last_cleanup: Optional[datetime] = None
        self._cleanup_interval = 3600  # Cleanup unused agents every hour
        self._agent_ttl = 24  # Time to live for unused agents in hours

    async def initialize_agent(
        self,
        model_id: str,
        user_id: Optional[str] = None,
        session_id: Optional[str] = None,
        cleanup_old: bool = True,
        config: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        """Initialize or retrieve an Agentic RAG agent.
        
        Args:
            model_id: ID of the model to use
            user_id: Optional user identifier
            session_id: Optional session ID for persistence
            cleanup_old: Whether to cleanup old unused agents
            config: Optional agent configuration
            
        Returns:
            Dict containing agent_key and session_id
            
        Raises:
            AgentOperationError: If initialization fails
        """
        if not model_id:
            raise ValueError("model_id is required")
            
        try:
            # Cleanup old agents if needed
            if cleanup_old:
                await self._cleanup_unused_agents()
                
            # Generate session ID if not provided
            if not session_id:
                session_id = str(uuid.uuid4())
                
            agent_key = f"{model_id}_{session_id}"
            
            if agent_key not in self.agent_instances:
                agent = get_agentic_rag_agent(
                    model_id=model_id,
                    user_id=user_id,
                    session_id=session_id,
                    debug_mode=True,
                    **config or {}
                )
                self.agent_instances[agent_key] = agent
                
                # Initialize agent memory
                agent.memory = []
                
                # Add initialization metadata
                agent.metadata = {
                    "created_at": datetime.now().isoformat(),
                    "model_id": model_id,
                    "user_id": user_id,
                    "config": config
                }
            
            agent = self.agent_instances[agent_key]
            agent.last_used = datetime.now()
            
            return {
                "agent_key": agent_key,
                "session_id": session_id,
                "created_at": agent.metadata.get("created_at"),
                "model_id": model_id
            }
        except Exception as e:
            raise AgentOperationError(f"Failed to initialize agent: {str(e)}")

    async def chat(
        self, 
        agent_key: str, 
        message: str,
        stream: bool = True
    ) -> Dict[str, Any]:
        """Process a chat message using the specified agent.
        
        Args:
            agent_key: Key of the agent to use
            message: User message to process
            stream: Whether to stream the response
            
        Returns:
            Dict containing response chunks and session info
            
        Raises:
            AgentNotFoundError: If agent is not found
            AgentOperationError: If chat processing fails
        """
        agent = self._get_agent(agent_key)
        agent.last_used = datetime.now()
        
        try:
            # Add user message to memory
            agent.memory.append({
                "role": "user",
                "content": message,
                "timestamp": datetime.now().isoformat()
            })
            
            # Process message
            response = await agent.run(message, stream=stream)
            
            chunks = []
            if stream:
                async for chunk in response:
                    chunks.append({
                        "content": chunk.content,
                        "tools": chunk.tools
                    })
                response_text = "".join(c["content"] for c in chunks)
            else:
                response_text = response.content
                chunks = [{
                    "content": response_text,
                    "tools": response.tools
                }]
            
            # Add assistant response to memory
            agent.memory.append({
                "role": "assistant",
                "content": response_text,
                "timestamp": datetime.now().isoformat()
            })
                
            return {
                "chunks": chunks,
                "session_id": agent.session_id,
                "timestamp": datetime.now().isoformat()
            }
        except Exception as e:
            raise AgentOperationError(f"Failed to process chat: {str(e)}")

    async def add_documents(
        self,
        agent_key: str,
        documents: List[Document],
        upsert: bool = True
    ) -> Dict[str, Any]:
        """Add documents to the agent's knowledge base.
        
        Args:
            agent_key: Key of the agent to use
            documents: List of documents to add
            upsert: Whether to update existing documents
            
        Returns:
            Dict containing success status and document count
            
        Raises:
            AgentNotFoundError: If agent is not found
            AgentOperationError: If adding documents fails
        """
        agent = self._get_agent(agent_key)
        agent.last_used = datetime.now()
        
        try:
            agent.knowledge.load_documents(documents, upsert=upsert)
            
            # Add system message about documents
            agent.memory.append({
                "role": "system",
                "content": f"Added {len(documents)} documents to knowledge base",
                "timestamp": datetime.now().isoformat()
            })
            
            return {
                "success": True,
                "document_count": len(documents),
                "upsert": upsert
            }
        except Exception as e:
            raise AgentOperationError(f"Failed to add documents: {str(e)}")

    async def clear_knowledge_base(self, agent_key: str) -> Dict[str, bool]:
        """Clear the agent's knowledge base.
        
        Args:
            agent_key: Key of the agent to use
            
        Returns:
            Dict indicating success status
            
        Raises:
            AgentNotFoundError: If agent is not found
            AgentOperationError: If clearing knowledge base fails
        """
        agent = self._get_agent(agent_key)
        agent.last_used = datetime.now()
        
        try:
            agent.knowledge.vector_db.delete()
            
            # Add system message about clearing
            agent.memory.append({
                "role": "system",
                "content": "Knowledge base cleared",
                "timestamp": datetime.now().isoformat()
            })
            
            return {"success": True}
        except Exception as e:
            raise AgentOperationError(f"Failed to clear knowledge base: {str(e)}")

    async def get_chat_history(
        self,
        agent_key: str,
        limit: int = 10,
        include_system: bool = False
    ) -> List[Dict[str, Any]]:
        """Get chat history for an agent.
        
        Args:
            agent_key: Key of the agent to use
            limit: Maximum number of messages to return
            include_system: Whether to include system messages
            
        Returns:
            List of chat messages
            
        Raises:
            AgentNotFoundError: If agent is not found
        """
        agent = self._get_agent(agent_key)
        messages = agent.memory
        
        if not include_system:
            messages = [m for m in messages if m["role"] != "system"]
            
        return messages[-limit:]

    async def get_conversation_summary(
        self,
        agent_key: str,
        max_tokens: int = 500
    ) -> Dict[str, Any]:
        """Get a summary of the current conversation.
        
        Args:
            agent_key: Key of the agent to use
            max_tokens: Maximum length of summary in tokens
            
        Returns:
            Dict containing summary and metadata
            
        Raises:
            AgentNotFoundError: If agent is not found
        """
        agent = self._get_agent(agent_key)
        messages = agent.memory
        
        # Use the agent's model to generate a summary
        summary_prompt = "Summarize the following conversation:\n\n"
        for msg in messages:
            summary_prompt += f"{msg['role'].title()}: {msg['content']}\n"
            
        response = await agent.run(summary_prompt, stream=False)
        
        return {
            "summary": response.content,
            "message_count": len(messages),
            "timestamp": datetime.now().isoformat()
        }

    async def clear_chat_history(self, agent_key: str) -> Dict[str, bool]:
        """Clear chat history for an agent.
        
        Args:
            agent_key: Key of the agent to use
            
        Returns:
            Dict indicating success status
            
        Raises:
            AgentNotFoundError: If agent is not found
        """
        agent = self._get_agent(agent_key)
        agent.memory = []
        return {"success": True}

    async def get_memory_stats(self, agent_key: str) -> Dict[str, Any]:
        """Get memory usage statistics for an agent.
        
        Args:
            agent_key: Key of the agent to use
            
        Returns:
            Dict containing memory statistics
            
        Raises:
            AgentNotFoundError: If agent is not found
        """
        agent = self._get_agent(agent_key)
        messages = agent.memory
        
        stats = {
            "total_messages": len(messages),
            "message_types": {},
            "total_tokens": 0  # Would need token counting implementation
        }
        
        for msg in messages:
            role = msg["role"]
            stats["message_types"][role] = stats["message_types"].get(role, 0) + 1
            
        return stats

    def _get_agent(self, agent_key: str) -> Agent:
        """Get agent instance by key.
        
        Args:
            agent_key: Key of the agent to retrieve
            
        Returns:
            Agent instance
            
        Raises:
            AgentNotFoundError: If agent is not found
        """
        agent = self.agent_instances.get(agent_key)
        if not agent:
            raise AgentNotFoundError(f"Agent not found: {agent_key}")
        return agent

    async def _cleanup_unused_agents(self) -> None:
        """Clean up unused agent instances."""
        now = datetime.now()
        if (self._last_cleanup and 
            (now - self._last_cleanup).total_seconds() < self._cleanup_interval):
            return
            
        self._last_cleanup = now
        cutoff_time = now - timedelta(hours=self._agent_ttl)
        
        # Find unused agents
        to_remove = []
        for key, agent in self.agent_instances.items():
            if hasattr(agent, "last_used") and agent.last_used < cutoff_time:
                to_remove.append(key)
                
        # Clean up agents
        for key in to_remove:
            del self.agent_instances[key]

    async def get_agent_info(self, agent_key: str) -> Dict[str, Any]:
        """Get information about an agent.
        
        Args:
            agent_key: Key of the agent
            
        Returns:
            Dict containing agent information
            
        Raises:
            AgentNotFoundError: If agent is not found
        """
        agent = self._get_agent(agent_key)
        return {
            "agent_key": agent_key,
            "session_id": agent.session_id,
            "model_id": agent.metadata.get("model_id"),
            "user_id": agent.metadata.get("user_id"),
            "created_at": agent.metadata.get("created_at"),
            "last_used": getattr(agent, "last_used", None),
            "config": agent.metadata.get("config", {}),
            "memory_size": len(agent.memory)
        }

    async def list_agents(
        self,
        user_id: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        """List all available agents.
        
        Args:
            user_id: Optional user ID to filter by
            
        Returns:
            List of agent information dictionaries
        """
        agents = []
        for key, agent in self.agent_instances.items():
            if user_id and agent.metadata.get("user_id") != user_id:
                continue
            agents.append(await self.get_agent_info(key))
        return agents

    async def delete_agent(self, agent_key: str) -> Dict[str, bool]:
        """Delete an agent and clean up its resources.
        
        Args:
            agent_key: Key of the agent to delete
            
        Returns:
            Dict indicating success status
            
        Raises:
            AgentNotFoundError: If agent is not found
            AgentOperationError: If deletion fails
        """
        agent = self._get_agent(agent_key)
        
        try:
            # Clear knowledge base
            await self.clear_knowledge_base(agent_key)
            
            # Remove agent instance
            del self.agent_instances[agent_key]
            
            return {"success": True}
        except Exception as e:
            raise AgentOperationError(f"Failed to delete agent: {str(e)}")

    async def update_agent_config(
        self,
        agent_key: str,
        config: Dict[str, Any]
    ) -> Dict[str, Any]:
        """Update agent configuration.
        
        Args:
            agent_key: Key of the agent to update
            config: New configuration dictionary
            
        Returns:
            Dict containing updated agent information
            
        Raises:
            AgentNotFoundError: If agent is not found
            AgentOperationError: If update fails
        """
        agent = self._get_agent(agent_key)
        
        try:
            # Update agent configuration
            agent.metadata["config"] = {
                **(agent.metadata.get("config", {})),
                **config
            }
            
            # Apply configuration
            for key, value in config.items():
                if hasattr(agent, key):
                    setattr(agent, key, value)
            
            return await self.get_agent_info(agent_key)
        except Exception as e:
            raise AgentOperationError(f"Failed to update agent config: {str(e)}") 