"""FastAPI router for agent service endpoints.

This module provides REST API endpoints for agent-related operations including:
- Chat interactions with agents
- Agent configuration and management
"""

from typing import Dict, List, Optional, Any
from fastapi import APIRouter, HTTPException, Query
from functools import wraps

from service.session_service import SessionService
from service.exceptions import SessionOperationError
from api.models import (
    BaseResponse,
    AgentInfo,
    ChatResponse,
    ChatRequest,
    AgentConfigRequest,
)

# Initialize router
router = APIRouter(prefix="/api/agent", tags=["agent"])

# Initialize service
session_service = SessionService()

# Error Handling
def handle_agent_errors(func):
    """Decorator to handle agent-related errors."""
    @wraps(func)
    async def wrapper(*args, **kwargs):
        try:
            result = await func(*args, **kwargs)
            return BaseResponse(
                success=True,
                message="Operation completed successfully",
                data=result
            )
        except SessionOperationError as e:
            raise HTTPException(status_code=404, detail=str(e))
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")
    return wrapper

# Endpoints
@router.post("/chat/{session_id}", response_model=BaseResponse[ChatResponse])
@handle_agent_errors
async def chat(session_id: str, request: ChatRequest) -> Dict[str, Any]:
    """Process a chat message in a specific session.
    
    Args:
        session_id: Session identifier
        request: Chat request with message
        
    Returns:
        Chat response with message and agent info
    """
    return await session_service.chat(
        session_id=session_id,
        message=request.message,
        stream=request.stream
    )

@router.get("/info/{session_id}", response_model=BaseResponse[AgentInfo])
@handle_agent_errors
async def get_agent_info(session_id: str) -> Dict[str, Any]:
    """Get information about an agent in a specific session.
    
    Args:
        session_id: Session identifier
        
    Returns:
        Agent information
    """
    session = await session_service.get_session(session_id)
    return {
        "agent_key": session["agent_key"],
        "model_id": session["model_id"],
        "created_at": session["created_at"],
        "config": session.get("config"),
        "metadata": session.get("metadata")
    }

@router.put("/config/{session_id}", response_model=BaseResponse[AgentInfo])
@handle_agent_errors
async def update_agent_config(session_id: str, request: AgentConfigRequest) -> Dict[str, Any]:
    """Update agent configuration.
    
    Args:
        session_id: Session identifier
        request: Configuration update request
        
    Returns:
        Updated agent information
    """
    config = {}
    if request.model_id:
        config["model_id"] = request.model_id
    if request.config:
        config.update(request.config)
        
    return await session_service.update_session_config(
        session_id=session_id,
        config=config
    )