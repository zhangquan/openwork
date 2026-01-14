"""Chat router for FastAPI endpoints."""
from fastapi import APIRouter, BackgroundTasks, HTTPException, Depends
from fastapi.responses import StreamingResponse
from typing import Dict, Any, Optional, List, AsyncGenerator
from service.chat_service import ChatService
from pydantic import BaseModel
from api.dependencies import get_chat_service, get_active_agents
import json

router = APIRouter()

# Pydantic models for request validation
class ChatRequest(BaseModel):
    message: str
    user_id: str
    session_id: Optional[str] = None
    embedder_id: Optional[str] = None
    config: Optional[Dict[str, Any]] = None

class CancelRequest(BaseModel):
    user_id: str
    session_id: Optional[str] = None

class HistoryRequest(BaseModel):
    user_id: str
    session_id: Optional[str] = None
    limit: int = 50

@router.post("/stream")
async def stream_chat(
    request: ChatRequest,
    chat_service: ChatService = Depends(get_chat_service),
    active_agents: Dict[str, Any] = Depends(get_active_agents)
):
    """Stream chat responses."""
    # Create agent and store it for potential cancellation
    # Access model_id from the config dictionary
    model_id = request.config.get("modelConfig", {}).get("modelId") if request.config else None
    embedder_id = request.config.get("modelConfig", {}).get("embedderId") if request.config else request.embedder_id
    
    if not model_id:
        raise HTTPException(status_code=400, detail="Model ID is required")
    
    agent = chat_service.get_agent(
        model_id=model_id,
        embedder_id=embedder_id,
        user_id=request.user_id,
        session_id=request.session_id,
        config=request.config
    )
    
    # Store agent instance for cancellation
    agent_key = f"{request.user_id}:{request.session_id or 'default'}"
    active_agents[agent_key] = agent
    
    # Create streaming response
    async def generate_response():
        async for chunk in chat_service.stream(
            message=request.message,
            user_id=request.user_id,
            session_id=request.session_id,
            model_id=model_id,
            embedder_id=embedder_id,
            config=request.config
        ):
            yield f"data: {json.dumps(chunk)}\n\n"
    
    return StreamingResponse(
        generate_response(),
        media_type="text/event-stream"
    )

@router.post("/cancel")
async def cancel_task(
    request: CancelRequest,
    active_agents: Dict[str, Any] = Depends(get_active_agents)
):
    """Cancel an active chat task."""
    agent_key = f"{request.user_id}:{request.session_id or 'default'}"
    
    if agent_key in active_agents:
        agent = active_agents[agent_key]
        # If agent has a cancel method, call it
        if hasattr(agent, 'cancel') and callable(agent.cancel):
            success = agent.cancel()
            # Remove from active agents list
            del active_agents[agent_key]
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

@router.post("/history")
async def get_chat_history(
    request: HistoryRequest,
    chat_service: ChatService = Depends(get_chat_service)
):
    """Get chat history for a user/session."""
    try:
        history = await chat_service.get_chat_history(
            user_id=request.user_id,
            session_id=request.session_id,
            limit=request.limit
        )
        return history
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/history/{session_id}")
async def get_chat_history_by_session(
    session_id: str,
    limit: int = 50,
    chat_service: ChatService = Depends(get_chat_service)
):
    """Get chat history for a session using GET method to align with frontend."""
    try:
        # Using a default user_id since frontend doesn't provide one
        history = await chat_service.get_chat_history(
            user_id="current_user",  # This should match what's used in the frontend
            session_id=session_id,
            limit=limit
        )
        return history
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e)) 