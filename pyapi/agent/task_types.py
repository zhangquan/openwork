"""Shared data types for task management

This module contains shared data structures used by the task planner agent and related tools.
It helps avoid circular imports by centralizing common type definitions.
"""

from typing import Optional, List
from dataclasses import dataclass
from enum import Enum
from datetime import datetime


class TaskStatus(Enum):
    """Enum representing the possible states of a task step."""
    PLANNING = "planning"
    EXECUTING = "executing"
    VALIDATING = "validating"
    DONE = "done"
    ERROR = "error"
    RETRYING = "retrying"


@dataclass
class TaskStep:
    """Represents a single step in a task execution plan."""
    description: str
    status: TaskStatus
    previous_step: Optional[str] = None
    result: Optional[str] = None
    validation: Optional[str] = None
    error: Optional[str] = None
    retry_count: int = 0
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    step: int = 0


@dataclass
class TaskResult:
    """Represents the final result of a task execution."""
    success: bool
    message: str
    steps: List[TaskStep]
    summary: Optional[str] = None
    error: Optional[str] = None


@dataclass
class ValidationResponse:
    """Data class for parsed validation response"""
    state_analysis: str
    progress_evaluation: str
    challenges: str
    next_step: str
    reasoning: str
    
    @property
    def status(self) -> str:
        """Determine if the task is done based on the next_step content"""
        return "DONE" if self.next_step.strip().upper() == "DONE" else "NEXT_TASK"
    
    @property
    def description(self) -> str:
        """Get a combined description of the current state"""
        return f"{self.state_analysis}\n\nProgress: {self.progress_evaluation}" 