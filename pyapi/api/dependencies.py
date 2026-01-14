"""Dependencies for FastAPI application."""
from fastapi import Depends
from service.chat_service import ChatService
from service.session_service import SessionService
from service.document_service import DocumentService
from service.plan_service import PlanService
from typing import Dict, Any

# Global active agents registry for cancellation
active_agents: Dict[str, Any] = {}

def get_chat_service():
    """Get chat service instance."""
    return ChatService()

def get_session_service():
    """Get session service instance."""
    return SessionService()

def get_document_service():
    """Get document service instance."""
    return DocumentService()

def get_plan_service():
    """Get plan service instance."""
    return PlanService()

def get_active_agents():
    """Get active agents registry."""
    return active_agents 