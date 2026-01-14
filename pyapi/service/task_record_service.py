"""Task Record Service - Service for recording and executing tasks using TaskPlannerAgent

This service provides functionality to:
1. Record task executions
2. Track task progress
3. Store task results
4. Manage task history
"""

from typing import Optional, Dict, Any, List, AsyncIterator
from datetime import datetime
import uuid
import logging
from dataclasses import dataclass, asdict

from agent.task_planner_agent import (
    TaskPlannerAgent,
    TaskStatus,
    TaskStep,
    TaskResult,
    get_task_planner_agent
)
from db.models import TaskRecord
from db.factory import get_session_db

@dataclass
class TaskRecordResponse:
    task_id: str
    status: str
    created_at: datetime
    completed_at: Optional[datetime] = None
    result: Optional[Dict[str, Any]] = None
    error: Optional[str] = None

class TaskRecordService:
    def __init__(self):
        self.logger = logging.getLogger(__name__)
        self.db = get_session_db()
        
    async def create_task(
        self,
        query: str,
        user_id: Optional[str] = None,
        model_id: str = "alibaba:qwen-max",
        debug_mode: bool = True
    ) -> TaskRecordResponse:
        """Create a new task record and start execution."""
        try:
            task_id = str(uuid.uuid4())
            
            # Create task record
            task_record = TaskRecord(
                id=task_id,
                user_id=user_id,
                query=query,
                status=TaskStatus.PLANNING.value,
                created_at=datetime.now()
            )
            
            # Store initial task record
            await self.db.save_task_record(task_record)
            
            return TaskRecordResponse(
                task_id=task_id,
                status=TaskStatus.PLANNING.value,
                created_at=task_record.created_at
            )
            
        except Exception as e:
            error_msg = f"Failed to create task: {str(e)}"
            self.logger.error(error_msg)
            raise
            
    async def execute_task(
        self,
        task_id: str,
        query: str,
        user_id: Optional[str] = None,
        model_id: str = "alibaba:qwen-max",
        debug_mode: bool = True
    ) -> AsyncIterator[Dict[str, Any]]:
        """Execute a task and stream results."""
        try:
            # Initialize agent
            agent = get_task_planner_agent(
                model_id=model_id,
                user_id=user_id,
                session_id=task_id,
                debug_mode=debug_mode
            )
            
            # Update task status to executing
            await self._update_task_status(task_id, TaskStatus.EXECUTING)
            
            # Execute task and stream results
            async for response in agent.run(query, stream=True):
                response_dict = {
                    "task_id": task_id,
                    "content": response.content,
                    "content_type": response.content_type,
                    "event": response.event
                }
                
                # Update task record on important events
                if response.event == "error":
                    await self._update_task_status(
                        task_id,
                        TaskStatus.ERROR,
                        error=response.content
                    )
                elif response.event == "complete":
                    await self._update_task_status(
                        task_id,
                        TaskStatus.DONE,
                        result={"final_response": response.content}
                    )
                    
                yield response_dict
                
        except Exception as e:
            error_msg = f"Failed to execute task {task_id}: {str(e)}"
            self.logger.error(error_msg)
            await self._update_task_status(task_id, TaskStatus.ERROR, error=error_msg)
            yield {
                "task_id": task_id,
                "content": error_msg,
                "content_type": "error",
                "event": "error"
            }
            
    async def get_task_status(self, task_id: str) -> TaskRecordResponse:
        """Get current status of a task."""
        try:
            task_record = await self.db.get_task_record(task_id)
            if not task_record:
                raise ValueError(f"Task {task_id} not found")
                
            return TaskRecordResponse(
                task_id=task_record.id,
                status=task_record.status,
                created_at=task_record.created_at,
                completed_at=task_record.completed_at,
                result=task_record.result,
                error=task_record.error
            )
            
        except Exception as e:
            error_msg = f"Failed to get task status: {str(e)}"
            self.logger.error(error_msg)
            raise
            
    async def list_user_tasks(
        self,
        user_id: str,
        limit: int = 10,
        offset: int = 0
    ) -> List[TaskRecordResponse]:
        """List tasks for a user."""
        try:
            task_records = await self.db.list_user_task_records(
                user_id,
                limit=limit,
                offset=offset
            )
            
            return [
                TaskRecordResponse(
                    task_id=record.id,
                    status=record.status,
                    created_at=record.created_at,
                    completed_at=record.completed_at,
                    result=record.result,
                    error=record.error
                )
                for record in task_records
            ]
            
        except Exception as e:
            error_msg = f"Failed to list user tasks: {str(e)}"
            self.logger.error(error_msg)
            raise
            
    async def _update_task_status(
        self,
        task_id: str,
        status: TaskStatus,
        result: Optional[Dict[str, Any]] = None,
        error: Optional[str] = None
    ):
        """Update task record status and related fields."""
        try:
            task_record = await self.db.get_task_record(task_id)
            if not task_record:
                raise ValueError(f"Task {task_id} not found")
                
            task_record.status = status.value
            
            if status in [TaskStatus.DONE, TaskStatus.ERROR]:
                task_record.completed_at = datetime.now()
                
            if result:
                task_record.result = result
                
            if error:
                task_record.error = error
                
            await self.db.save_task_record(task_record)
            
        except Exception as e:
            self.logger.error(f"Failed to update task status: {str(e)}")
            raise 