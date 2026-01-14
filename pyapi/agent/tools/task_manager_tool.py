import json
import logging
from typing import Optional, Dict, Any
from datetime import datetime

from agno.tools import Toolkit
from agno.utils.log import logger

from agent.task_types import TaskStatus, TaskResult


class TaskManagerTool(Toolkit):
    """
    Simplified Task Manager Tool for handling task lifecycle operations.
    
    This tool provides functionality for:
    1. Completing tasks successfully
    2. Handling task errors
    3. Retrying failed tasks
    4. Getting task status
    
    This version uses a single task context without requiring task IDs.
    
    Args:
        max_retries (Optional[int]): Maximum number of retry attempts for failed tasks
        auto_retry (Optional[bool]): Whether to automatically retry failed tasks
    """
    
    def __init__(
        self,
        max_retries: Optional[int] = 3,
        auto_retry: Optional[bool] = False,
    ):
        super().__init__(name="task_manager_tool")
        
        self.max_retries = max_retries
        self.auto_retry = auto_retry
        self.logger = logging.getLogger(__name__)
        
        # Single task context
        self.task = {
            "status": TaskStatus.PLANNING.value,
            "created_at": datetime.now().isoformat(),
            "completed_at": None,
            "result": {},
            "error": None,
            "progress": 0,
            "steps": [],
            "retry_count": 0
        }
        
        # Register all methods
        self.register(self.complete_task)
        self.register(self.fail_task)
        self.register(self.retry_task)
        self.register(self.get_task_status)
    
    def complete_task(
        self, 
        summary: Optional[str] = None,
        result: Optional[Dict[str, Any]] = None
    ) -> str:
        """
        Mark the task as successfully completed.
        
        Args:
            summary: Optional summary of the task execution
            result: Optional result data to store with the task
            
        Returns:
            JSON string with completion status
        """
        try:
            # Create a result dictionary
            result_data = result or {}
            if summary:
                result_data["summary"] = summary
                
            # Update task status
            self.task["status"] = TaskStatus.DONE.value
            self.task["completed_at"] = datetime.now().isoformat()
            
            # Update result (merge with existing result)
            current_result = self.task.get("result", {})
            current_result.update(result_data)
            self.task["result"] = current_result
            
            # Set progress to 100% if not already
            self.task["progress"] = 100
            
            return "Task completed successfully"
            
        except Exception as e:
            error_msg = f"Failed to complete task: {str(e)}"
            self.logger.error(error_msg)
            return error_msg
    
    def fail_task(
        self, 
        error: str,
        partial_result: Optional[Dict[str, Any]] = None
    ) -> str:
        """
        Mark the task as failed with an error.
        
        Args:
            error: Error message describing the failure
            partial_result: Optional partial results to store
            
        Returns:
            Error message
        """
        try:
            # Update task status
            self.task["status"] = TaskStatus.ERROR.value
            self.task["completed_at"] = datetime.now().isoformat()
            self.task["error"] = error
            
            # Update result if provided
            if partial_result:
                current_result = self.task.get("result", {})
                current_result.update(partial_result)
                self.task["result"] = current_result
            
            return f"Task failed: {error}"
            
        except Exception as e:
            error_msg = f"Failed to mark task as failed: {str(e)}"
            self.logger.error(error_msg)
            return error_msg
    
    def retry_task(
        self, 
        retry_reason: Optional[str] = None
    ) -> str:
        """
        Retry a failed task.
        
        Args:
            retry_reason: Optional reason for the retry
            
        Returns:
            Retry status message
        """
        try:
            # Get current retry count
            retry_count = self.task.get("retry_count", 0) + 1
            
            # Check if max retries exceeded
            if retry_count > self.max_retries:
                return f"Maximum retry attempts ({self.max_retries}) exceeded"
            
            # Update task status
            self.task["status"] = TaskStatus.RETRYING.value
            self.task["retry_count"] = retry_count
            self.task["completed_at"] = None  # Reset completion time
            
            # Update result with retry information
            current_result = self.task.get("result", {})
            current_result["last_retry_at"] = datetime.now().isoformat()
            current_result["retry_reason"] = retry_reason
            self.task["result"] = current_result
            
            return f"Task retry attempt {retry_count}/{self.max_retries}"
            
        except Exception as e:
            error_msg = f"Failed to retry task: {str(e)}"
            self.logger.error(error_msg)
            return error_msg
    
    def get_task_status(self) -> str:
        """
        Get the current status of the task.
        
        Returns:
            JSON string with task status information
        """
        try:
            return json.dumps({
                "status": self.task["status"],
                "progress": self.task.get("progress", 0),
                "error": self.task["error"],
                "retry_count": self.task.get("retry_count", 0),
                "result": self.task["result"]
            }, indent=2)
            
        except Exception as e:
            error_msg = f"Failed to get task status: {str(e)}"
            self.logger.error(error_msg)
            return error_msg


def get_task_manager_tool(
    max_retries: Optional[int] = 3,
    auto_retry: Optional[bool] = False
) -> TaskManagerTool:
    """
    Factory function to create and configure a TaskManagerTool.
    
    Args:
        max_retries: Maximum number of retry attempts for failed tasks
        auto_retry: Whether to automatically retry failed tasks
        
    Returns:
        Configured TaskManagerTool instance
    """
    return TaskManagerTool(
        max_retries=max_retries,
        auto_retry=auto_retry
    ) 