"""Session router for FastAPI endpoints."""
from fastapi import APIRouter, HTTPException, Depends
from typing import Dict, Any, Optional, List
from service.session_service import SessionService
from pydantic import BaseModel
from api.dependencies import get_session_service

router = APIRouter()

# Pydantic models for request validation
class CreateSessionRequest(BaseModel):
    user_id: str

class GetSessionRequest(BaseModel):
    session_id: str

class DeleteSessionRequest(BaseModel):
    session_id: str

class ListSessionsRequest(BaseModel):
    user_id: str

class RenameSessionRequest(BaseModel):
    session_id: str
    new_name: str

@router.post("/create")
async def create_session(
    request: CreateSessionRequest,
    session_service: SessionService = Depends(get_session_service)
):
    """Create a new session for a user."""
    try:
        session_id = await session_service.create_session(request.user_id)
        return {"session_id": session_id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/get")
async def get_session(
    request: GetSessionRequest,
    session_service: SessionService = Depends(get_session_service)
):
    """Get session details by ID."""
    try:
        session = await session_service.get_session(request.session_id)
        if not session:
            raise HTTPException(status_code=404, detail="Session not found")
        return session
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/delete")
async def delete_session(
    request: DeleteSessionRequest,
    session_service: SessionService = Depends(get_session_service)
):
    """Delete a session by ID."""
    try:
        success = await session_service.delete_session(request.session_id)
        if not success:
            raise HTTPException(status_code=404, detail="Session not found or could not be deleted")
        return {"success": success}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/list")
async def list_sessions(
    request: ListSessionsRequest,
    session_service: SessionService = Depends(get_session_service)
):
    """List all sessions for a user."""
    try:
        sessions = await session_service.list_sessions(request.user_id)
        return sessions
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/rename")
async def rename_session(
    request: RenameSessionRequest,
    session_service: SessionService = Depends(get_session_service)
):
    """Rename a session."""
    try:
        success = await session_service.rename_session(request.session_id, request.new_name)
        if not success:
            raise HTTPException(status_code=404, detail="Session not found or could not be renamed")
        return {"success": success}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e)) 