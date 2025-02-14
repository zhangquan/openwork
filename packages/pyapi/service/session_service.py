"""Session management service.

This service handles all session-related operations including:
- Session lifecycle management
- Service coordination
- User session tracking
- High-level API for frontend
"""

from typing import Dict, List, Optional, Any
from datetime import datetime
import uuid

from agno.document import Document

from service.agent_service import AgentService
from service.document_service import DocumentService
from service.exceptions import SessionOperationError

class SessionService:
    """Service for managing user sessions and coordinating between services.
    
    This service provides a high-level API for the frontend, including:
    - Session management
    - Service coordination
    - User interaction handling
    - Document processing
    """
    
    def __init__(self):
        """Initialize session service."""
        self.agent_service = AgentService()
        self.document_service = DocumentService()
        self._sessions: Dict[str, Dict[str, Any]] = {}

    async def create_session(
        self,
        model_id: str,
        user_id: Optional[str] = None,
        config: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        """Create a new session.
        
        Args:
            model_id: ID of the model to use
            user_id: Optional user identifier
            config: Optional agent configuration
            
        Returns:
            Dict containing session information
            
        Raises:
            SessionOperationError: If session creation fails
        """
        try:
            # Initialize agent
            result = await self.agent_service.initialize_agent(
                model_id=model_id,
                user_id=user_id,
                config=config
            )
            
            session_id = result["session_id"]
            agent_key = result["agent_key"]
            
            # Store session info
            self._sessions[session_id] = {
                "agent_key": agent_key,
                "user_id": user_id,
                "created_at": datetime.now().isoformat(),
                "model_id": model_id,
                "config": config
            }
            
            return {
                "session_id": session_id,
                "agent_key": agent_key,
                "created_at": self._sessions[session_id]["created_at"],
                "model_id": model_id
            }
        except Exception as e:
            raise SessionOperationError(f"Failed to create session: {str(e)}")

    async def get_session(self, session_id: str) -> Dict[str, Any]:
        """Get session information.
        
        Args:
            session_id: Session identifier
            
        Returns:
            Dict containing session information
            
        Raises:
            SessionOperationError: If session not found
        """
        session = self._sessions.get(session_id)
        if not session:
            raise SessionOperationError(f"Session not found: {session_id}")
            
        try:
            agent_info = await self.agent_service.get_agent_info(session["agent_key"])
            return {**session, **agent_info}
        except Exception as e:
            raise SessionOperationError(f"Failed to get session info: {str(e)}")

    async def list_sessions(
        self,
        user_id: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        """List available sessions.
        
        Args:
            user_id: Optional user ID to filter by
            
        Returns:
            List of session information dictionaries
        """
        sessions = []
        for session_id, session in self._sessions.items():
            if user_id and session["user_id"] != user_id:
                continue
            try:
                session_info = await self.get_session(session_id)
                sessions.append(session_info)
            except SessionOperationError:
                continue
        return sessions

    async def delete_session(self, session_id: str) -> Dict[str, bool]:
        """Delete a session and clean up resources.
        
        Args:
            session_id: Session identifier
            
        Returns:
            Dict indicating success status
            
        Raises:
            SessionOperationError: If deletion fails
        """
        session = self._sessions.get(session_id)
        if not session:
            raise SessionOperationError(f"Session not found: {session_id}")
            
        try:
            # Delete agent
            await self.agent_service.delete_agent(session["agent_key"])
            
            # Remove session
            del self._sessions[session_id]
            
            return {"success": True}
        except Exception as e:
            raise SessionOperationError(f"Failed to delete session: {str(e)}")

    async def chat(
        self,
        session_id: str,
        message: str,
        stream: bool = True
    ) -> Dict[str, Any]:
        """Process a chat message in a session.
        
        Args:
            session_id: Session identifier
            message: User message to process
            stream: Whether to stream the response
            
        Returns:
            Dict containing response and session info
            
        Raises:
            SessionOperationError: If chat processing fails
        """
        session = self._sessions.get(session_id)
        if not session:
            raise SessionOperationError(f"Session not found: {session_id}")
            
        try:
            result = await self.agent_service.chat(
                agent_key=session["agent_key"],
                message=message,
                stream=stream
            )
            return {**result, "session_id": session_id}
        except Exception as e:
            raise SessionOperationError(f"Failed to process chat: {str(e)}")

    async def add_document(
        self,
        session_id: str,
        doc_type: str,
        content: str,
        url: Optional[str] = None,
        metadata: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        """Add a document to the session's knowledge base.
        
        Args:
            session_id: Session identifier
            doc_type: Type of document
            content: Document content or URL
            url: Optional URL for downloading
            metadata: Optional document metadata
            
        Returns:
            Dict containing success status
            
        Raises:
            SessionOperationError: If document processing fails
        """
        session = self._sessions.get(session_id)
        if not session:
            raise SessionOperationError(f"Session not found: {session_id}")
            
        try:
            # Process document
            documents = await self.document_service.process_document(
                doc_type=doc_type,
                content=content,
                url=url,
                metadata=metadata
            )
            
            # Add to agent's knowledge base
            result = await self.agent_service.add_documents(
                agent_key=session["agent_key"],
                documents=documents
            )
            
            return {
                **result,
                "session_id": session_id,
                "document_count": len(documents)
            }
        except Exception as e:
            raise SessionOperationError(f"Failed to add document: {str(e)}")

    async def clear_knowledge_base(self, session_id: str) -> Dict[str, bool]:
        """Clear the session's knowledge base.
        
        Args:
            session_id: Session identifier
            
        Returns:
            Dict indicating success status
            
        Raises:
            SessionOperationError: If clearing fails
        """
        session = self._sessions.get(session_id)
        if not session:
            raise SessionOperationError(f"Session not found: {session_id}")
            
        try:
            result = await self.agent_service.clear_knowledge_base(session["agent_key"])
            return {**result, "session_id": session_id}
        except Exception as e:
            raise SessionOperationError(f"Failed to clear knowledge base: {str(e)}")

    async def get_chat_history(
        self,
        session_id: str,
        limit: int = 10,
        include_system: bool = False
    ) -> List[Dict[str, Any]]:
        """Get chat history for a session.
        
        Args:
            session_id: Session identifier
            limit: Maximum number of messages
            include_system: Whether to include system messages
            
        Returns:
            List of chat messages
            
        Raises:
            SessionOperationError: If retrieval fails
        """
        session = self._sessions.get(session_id)
        if not session:
            raise SessionOperationError(f"Session not found: {session_id}")
            
        try:
            return await self.agent_service.get_chat_history(
                agent_key=session["agent_key"],
                limit=limit,
                include_system=include_system
            )
        except Exception as e:
            raise SessionOperationError(f"Failed to get chat history: {str(e)}")

    async def get_conversation_summary(
        self,
        session_id: str,
        max_tokens: int = 500
    ) -> Dict[str, Any]:
        """Get a summary of the session's conversation.
        
        Args:
            session_id: Session identifier
            max_tokens: Maximum summary length
            
        Returns:
            Dict containing summary and metadata
            
        Raises:
            SessionOperationError: If summarization fails
        """
        session = self._sessions.get(session_id)
        if not session:
            raise SessionOperationError(f"Session not found: {session_id}")
            
        try:
            result = await self.agent_service.get_conversation_summary(
                agent_key=session["agent_key"],
                max_tokens=max_tokens
            )
            return {**result, "session_id": session_id}
        except Exception as e:
            raise SessionOperationError(f"Failed to get conversation summary: {str(e)}")

    async def clear_chat_history(self, session_id: str) -> Dict[str, bool]:
        """Clear chat history for a session.
        
        Args:
            session_id: Session identifier
            
        Returns:
            Dict indicating success status
            
        Raises:
            SessionOperationError: If clearing fails
        """
        session = self._sessions.get(session_id)
        if not session:
            raise SessionOperationError(f"Session not found: {session_id}")
            
        try:
            result = await self.agent_service.clear_chat_history(session["agent_key"])
            return {**result, "session_id": session_id}
        except Exception as e:
            raise SessionOperationError(f"Failed to clear chat history: {str(e)}")

    async def update_session_config(
        self,
        session_id: str,
        config: Dict[str, Any]
    ) -> Dict[str, Any]:
        """Update session configuration.
        
        Args:
            session_id: Session identifier
            config: New configuration
            
        Returns:
            Dict containing updated session info
            
        Raises:
            SessionOperationError: If update fails
        """
        session = self._sessions.get(session_id)
        if not session:
            raise SessionOperationError(f"Session not found: {session_id}")
            
        try:
            # Update agent config
            result = await self.agent_service.update_agent_config(
                agent_key=session["agent_key"],
                config=config
            )
            
            # Update session config
            session["config"] = {
                **(session.get("config", {})),
                **config
            }
            
            return {**result, "session_id": session_id}
        except Exception as e:
            raise SessionOperationError(f"Failed to update session config: {str(e)}")

    async def get_session_stats(self, session_id: str) -> Dict[str, Any]:
        """Get statistics for a session.
        
        Args:
            session_id: Session identifier
            
        Returns:
            Dict containing session statistics
            
        Raises:
            SessionOperationError: If retrieval fails
        """
        session = self._sessions.get(session_id)
        if not session:
            raise SessionOperationError(f"Session not found: {session_id}")
            
        try:
            memory_stats = await self.agent_service.get_memory_stats(session["agent_key"])
            
            return {
                "session_id": session_id,
                "created_at": session["created_at"],
                "model_id": session["model_id"],
                "user_id": session["user_id"],
                "memory_stats": memory_stats,
                "config": session.get("config", {})
            }
        except Exception as e:
            raise SessionOperationError(f"Failed to get session stats: {str(e)}") 