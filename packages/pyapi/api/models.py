"""Shared API models.

This module contains shared models used across different API endpoints including:
- Standard response models
- Common data models
- Shared request/response types
"""

from typing import Dict, List, Optional, Any, Generic, TypeVar
from pydantic import BaseModel
from datetime import datetime

T = TypeVar('T')

# Standard Response Models
class BaseResponse(BaseModel, Generic[T]):
    """Base response model for all API endpoints."""
    success: bool
    message: str
    data: Optional[T] = None

# Common Models
class SessionInfo(BaseModel):
    """Session information model."""
    session_id: str
    agent_key: str
    created_at: str
    model_id: str
    user_id: Optional[str] = None
    config: Optional[Dict[str, Any]] = None

class AgentInfo(BaseModel):
    """Agent information model."""
    agent_key: str
    model_id: str
    created_at: str
    config: Optional[Dict[str, Any]] = None
    metadata: Optional[Dict[str, Any]] = None

class MessageInfo(BaseModel):
    """Message information model."""
    content: str
    role: str
    timestamp: str
    metadata: Optional[Dict[str, Any]] = None

class ChatResponse(BaseModel):
    """Chat response model."""
    message: MessageInfo
    agent_info: AgentInfo
    session_id: str

# Request Models
class CreateSessionRequest(BaseModel):
    """Request to create a new agent session."""
    message: str
    model_id: str
    user_id: Optional[str] = None
    config: Optional[Dict[str, Any]] = None

class UpdateModelRequest(BaseModel):
    """Request to update session model."""
    model_id: str

class ChatRequest(BaseModel):
    """Chat request with required message."""
    message: str
    stream: bool = True

class AgentConfigRequest(BaseModel):
    """Request to update agent configuration."""
    model_id: Optional[str] = None
    config: Optional[Dict[str, Any]] = None 