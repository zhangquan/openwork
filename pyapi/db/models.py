from typing import Optional, Dict, Any
from datetime import datetime
from dataclasses import dataclass

@dataclass
class TaskRecord:
    """Model for storing task execution records."""
    id: str
    user_id: Optional[str]
    query: str
    status: str
    created_at: datetime
    completed_at: Optional[datetime] = None
    result: Optional[Dict[str, Any]] = None
    error: Optional[str] = None 