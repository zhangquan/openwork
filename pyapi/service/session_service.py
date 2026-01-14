from typing import Optional, List, Dict, Any
from agent.agentic_rag import get_agentic_rag_agent
from db.factory import get_session_db


class SessionService:
    def __init__(self):
        self.session_db = get_session_db()

    async def create_session(self, user_id: str) -> str:
        """Create a new session for the user.
        
        Args:
            user_id: The ID of the user
            
        Returns:
            str: The created session ID
        """
        session = await self.session_db.create_session(user_id)
        return session.id

    async def get_session(self, session_id: str) -> Optional[dict]:
        """Get session details by ID.
        
        Args:
            session_id: The session ID to retrieve
            
        Returns:
            Optional[dict]: Session details if found
        """
        session = await self.session_db.get_session(session_id)
        if session:
            return {
                "id": session.id,
                "user_id": session.user_id,
                "created_at": session.created_at,
                "updated_at": session.updated_at
            }
        return None

    async def delete_session(self, session_id: str) -> bool:
        """Delete a session.
        
        Args:
            session_id: The session ID to delete
            
        Returns:
            bool: True if deleted successfully
        """
        return await self.session_db.delete_session(session_id)

    async def list_sessions(self, user_id: str, offset: int = 0, limit: int = 10) -> Dict[str, Any]:
        """List sessions for a user with pagination support.
        
        Args:
            user_id: The ID of the user
            offset: Number of sessions to skip (default: 0)
            limit: Maximum number of sessions to return (default: 10)
            
        Returns:
            Dict[str, Any]: Dictionary containing:
                - total: Total number of sessions
                - sessions: List of session details
        """
        # Get all sessions to count total
        all_sessions = await self.session_db.list_sessions(user_id)
        total = len(all_sessions)
        
        # Apply pagination
        paginated_sessions = all_sessions[offset:offset + limit]
        
        return {
            "total": total,
            "sessions": [
                {
                    "id": session.id,
                    "user_id": session.user_id,
                    "name": session.name if hasattr(session, 'name') else None,
                    "created_at": session.created_at,
                    "updated_at": session.updated_at
                }
                for session in paginated_sessions
            ]
        }

    async def rename_session(self, session_id: str, new_name: str) -> bool:
        """Rename a session.
        
        Args:
            session_id: The ID of the session to rename
            new_name: The new name for the session
            
        Returns:
            bool: True if renamed successfully
        """
        return await self.session_db.update_session(session_id, {"name": new_name})