"""FastAPI router for session management endpoints.

This module provides REST API endpoints for session-related operations including:
- Session creation and management
- Session configuration
- Session listing and retrieval
"""

from typing import Dict, List, Optional, Any
from fastapi import APIRouter, HTTPException, Query
from functools import wraps

from service.session_service import SessionService
from service.exceptions import SessionOperationError
from api.models import (
    BaseResponse,
    SessionInfo,
    MessageInfo,
    CreateSessionRequest,
    UpdateModelRequest,
)

# Initialize router
router = APIRouter(prefix="/api/agent/sessions", tags=["sessions"])

# Initialize service
session_service = SessionService()

# Error Handling
def handle_session_errors(func):
    """Decorator to handle session-related errors."""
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
@router.post("", response_model=BaseResponse[SessionInfo])
@handle_session_errors
async def create_session(request: CreateSessionRequest) -> Dict[str, Any]:
    """Create a new agent session.
    
    Args:
        request: Session creation request with initial message and model ID
        
    Returns:
        Dict containing session information
    """
    config = request.config or {}
    config["initial_message"] = request.message
    
    return await session_service.create_session(
        model_id=request.model_id,
        user_id=request.user_id,
        config=config
    )

@router.get("", response_model=BaseResponse[List[SessionInfo]])
@handle_session_errors
async def list_sessions(user_id: str = Query(default=None, description="Optional user ID to filter sessions by")) -> List[Dict[str, Any]]:
    """List all available agent sessions.
    
    Args:
        user_id: Optional user ID to filter sessions by
        
    Returns:
        List of session information dictionaries
    """
    return await session_service.list_sessions(user_id=user_id)

@router.get("/{session_id}", response_model=BaseResponse[SessionInfo])
@handle_session_errors
async def get_session(session_id: str) -> Dict[str, Any]:
    """Get information about a specific agent session."""
    return await session_service.get_session(session_id)

@router.delete("/{session_id}", response_model=BaseResponse[Dict[str, bool]])
@handle_session_errors
async def delete_session(session_id: str) -> Dict[str, bool]:
    """Delete an agent session."""
    return await session_service.delete_session(session_id)

@router.put("/{session_id}/model", response_model=BaseResponse[SessionInfo])
@handle_session_errors
async def update_session_model(session_id: str, request: UpdateModelRequest) -> Dict[str, Any]:
    """Update the model for a specific session."""
    return await session_service.update_session_config(
        session_id=session_id,
        config={"model_id": request.model_id}
    )

@router.get("/{session_id}/messages", response_model=BaseResponse[List[MessageInfo]])
@handle_session_errors
async def get_session_messages(session_id: str) -> List[Dict[str, Any]]:
    """Get chat history for a specific session."""
    return await session_service.get_chat_history(session_id) 