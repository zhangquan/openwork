"""Agent memory management service.

This service handles all memory-related operations for agents, including:
- Chat history management
- Memory initialization and cleanup
- Conversation summarization
- Memory persistence and recovery
"""

from typing import Dict, List, Optional, Any
from datetime import datetime, timedelta

from agno.agent import Agent
from agno.agent import AgentMemory
from agno.memory.manager import MemoryManager
from agno.storage import Session

from .exceptions import AgentNotFoundError, MemoryOperationError

class MemoryService:
    """Service for managing agent memory and chat history.
    
    This service provides a centralized way to manage agent memories, including:
    - Chat history tracking
    - Memory initialization and cleanup
    - Conversation summarization
    - Memory persistence
    """
    
    def __init__(self):
        """Initialize the memory service."""
        self._last_cleanup: Optional[datetime] = None
        self._cleanup_interval = 3600  # Cleanup unused memories every hour
        self._memory_ttl = 24  # Time to live for memories in hours

    async def initialize_memory(
        self, 
        agent: Agent, 
        user_id: Optional[str] = None,
        persist: bool = True
    ) -> Dict[str, bool]:
        """Initialize or reinitialize agent memory.
        
        Args:
            agent: Agent instance to initialize memory for
            user_id: Optional user identifier for memory management
            persist: Whether to enable memory persistence
            
        Returns:
            Dict indicating success status and memory configuration
            
        Raises:
            MemoryOperationError: If memory initialization fails
        """
        try:
            memory = AgentMemory(
                db=agent.memory.db,
                create_user_memories=True,
                create_session_summary=True,
                manager=MemoryManager(
                    user_id=user_id,
                    model=agent.model,
                ),
                persist=persist
            )
            agent.memory = memory
            
            return {
                "success": True,
                "persist_enabled": persist,
                "user_id": user_id
            }
        except Exception as e:
            raise MemoryOperationError(f"Failed to initialize memory: {str(e)}")

    async def get_chat_history(
        self,
        agent: Agent,
        limit: int = 10,
        include_system: bool = False,
        start_time: Optional[datetime] = None
    ) -> List[Dict[str, Any]]:
        """Get recent chat history for an agent.
        
        Args:
            agent: Agent instance to get history for
            limit: Maximum number of messages to return
            include_system: Whether to include system messages
            start_time: Optional start time filter
            
        Returns:
            List of chat messages
            
        Raises:
            MemoryOperationError: If retrieving history fails
        """
        if not agent.memory:
            return []
            
        try:
            history = await agent.memory.get_chat_history(limit=limit)
            
            messages = []
            for msg in history:
                if not include_system and msg.role == "system":
                    continue
                    
                if start_time and msg.timestamp < start_time:
                    continue
                    
                messages.append({
                    "role": msg.role,
                    "content": msg.content,
                    "timestamp": msg.timestamp.isoformat() if msg.timestamp else None,
                    "metadata": msg.metadata
                })
                
            return messages
        except Exception as e:
            raise MemoryOperationError(f"Failed to retrieve chat history: {str(e)}")

    async def add_memory(
        self,
        agent: Agent,
        content: str,
        role: str = "user",
        metadata: Optional[Dict] = None,
        persist: bool = True
    ) -> Dict[str, bool]:
        """Add a new memory/message to agent's history.
        
        Args:
            agent: Agent instance to add memory to
            content: Content of the memory/message
            role: Role of the message (user/assistant/system)
            metadata: Optional metadata to attach
            persist: Whether to persist the memory
            
        Returns:
            Dict indicating success status
            
        Raises:
            MemoryOperationError: If adding memory fails
        """
        if not agent.memory:
            return {"success": False, "error": "No memory available"}
            
        try:
            await agent.memory.add_message(
                content=content,
                role=role,
                metadata=metadata or {},
                persist=persist
            )
            return {"success": True}
        except Exception as e:
            raise MemoryOperationError(f"Failed to add memory: {str(e)}")

    async def summarize_conversation(
        self,
        agent: Agent,
        max_tokens: int = 500,
        include_metadata: bool = True
    ) -> Dict[str, Any]:
        """Generate a summary of the current conversation.
        
        Args:
            agent: Agent instance to summarize conversation for
            max_tokens: Maximum length of summary in tokens
            include_metadata: Whether to include metadata in summary
            
        Returns:
            Dict containing summary and metadata
            
        Raises:
            MemoryOperationError: If summarization fails
        """
        if not agent.memory:
            return {"success": False, "error": "No memory available"}
            
        try:
            summary = await agent.memory.manager.summarize_conversation(
                max_tokens=max_tokens,
                include_metadata=include_metadata
            )
            return {
                "success": True,
                "summary": summary,
                "timestamp": datetime.now().isoformat(),
                "token_count": len(summary.split())
            }
        except Exception as e:
            raise MemoryOperationError(f"Failed to summarize conversation: {str(e)}")

    async def clear_memory(
        self, 
        agent: Agent,
        clear_persistent: bool = False
    ) -> Dict[str, bool]:
        """Clear all memories/history for an agent.
        
        Args:
            agent: Agent instance to clear memory for
            clear_persistent: Whether to also clear persistent memories
            
        Returns:
            Dict indicating success status
            
        Raises:
            MemoryOperationError: If clearing memory fails
        """
        if not agent.memory:
            return {"success": False, "error": "No memory available"}
            
        try:
            await agent.memory.clear(clear_persistent=clear_persistent)
            return {
                "success": True,
                "cleared_persistent": clear_persistent
            }
        except Exception as e:
            raise MemoryOperationError(f"Failed to clear memory: {str(e)}")

    async def get_memory_stats(self, agent: Agent) -> Dict[str, Any]:
        """Get statistics about agent's memory usage.
        
        Args:
            agent: Agent instance to get stats for
            
        Returns:
            Dict containing memory statistics
            
        Raises:
            MemoryOperationError: If retrieving stats fails
        """
        if not agent.memory:
            return {"success": False, "error": "No memory available"}
            
        try:
            history = await agent.memory.get_chat_history()
            
            stats = {
                "total_messages": len(history),
                "by_role": {},
                "has_summary": bool(agent.memory.manager.conversation_summary),
                "last_message": history[-1].timestamp.isoformat() if history else None,
                "memory_size": agent.memory.get_size(),
                "persistent": agent.memory.is_persistent()
            }
            
            # Count messages by role
            for msg in history:
                stats["by_role"][msg.role] = stats["by_role"].get(msg.role, 0) + 1
                
            return {
                "success": True,
                "stats": stats
            }
        except Exception as e:
            raise MemoryOperationError(f"Failed to get memory stats: {str(e)}")

    async def cleanup_old_memories(
        self, 
        agent: Agent, 
        max_age_hours: Optional[int] = None
    ) -> Dict[str, Any]:
        """Clean up old memories that exceed age limit.
        
        Args:
            agent: Agent instance to cleanup memories for
            max_age_hours: Maximum age of memories to keep in hours
            
        Returns:
            Dict containing cleanup results
            
        Raises:
            MemoryOperationError: If cleanup fails
        """
        if not agent.memory:
            return {"success": False, "error": "No memory available"}
            
        now = datetime.now()
        if (self._last_cleanup and 
            (now - self._last_cleanup).total_seconds() < self._cleanup_interval):
            return {"success": True, "message": "Cleanup skipped - too soon"}
            
        try:
            self._last_cleanup = now
            max_age = max_age_hours or self._memory_ttl
            cutoff_time = now - timedelta(hours=max_age)
            
            # Get messages older than cutoff
            old_messages = await agent.memory.get_chat_history()
            old_messages = [msg for msg in old_messages 
                          if msg.timestamp and msg.timestamp < cutoff_time]
            
            # Remove old messages
            for msg in old_messages:
                await agent.memory.remove_message(msg.id)
            
            return {
                "success": True,
                "cleaned_count": len(old_messages),
                "cutoff_time": cutoff_time.isoformat()
            }
        except Exception as e:
            raise MemoryOperationError(f"Failed to cleanup memories: {str(e)}")

    async def export_memories(
        self, 
        agent: Agent,
        include_system: bool = False
    ) -> Dict[str, Any]:
        """Export agent memories for backup/transfer.
        
        Args:
            agent: Agent instance to export memories from
            include_system: Whether to include system messages
            
        Returns:
            Dict containing exported memories
            
        Raises:
            MemoryOperationError: If export fails
        """
        try:
            history = await self.get_chat_history(
                agent=agent,
                include_system=include_system,
                limit=1000  # Reasonable limit for export
            )
            
            return {
                "success": True,
                "memories": history,
                "export_time": datetime.now().isoformat(),
                "memory_count": len(history)
            }
        except Exception as e:
            raise MemoryOperationError(f"Failed to export memories: {str(e)}")

    async def import_memories(
        self,
        agent: Agent,
        memories: List[Dict[str, Any]]
    ) -> Dict[str, bool]:
        """Import memories into agent's memory.
        
        Args:
            agent: Agent instance to import memories to
            memories: List of memory dictionaries to import
            
        Returns:
            Dict indicating success status
            
        Raises:
            MemoryOperationError: If import fails
        """
        try:
            for memory in memories:
                await self.add_memory(
                    agent=agent,
                    content=memory["content"],
                    role=memory["role"],
                    metadata=memory.get("metadata"),
                    persist=True
                )
                
            return {
                "success": True,
                "imported_count": len(memories)
            }
        except Exception as e:
            raise MemoryOperationError(f"Failed to import memories: {str(e)}") 