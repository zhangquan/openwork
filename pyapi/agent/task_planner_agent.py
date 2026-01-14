"""TaskPlannerAgent - An agent that can execute multi-step tasks with validation

This agent uses the base Agno agent functionality to:
1. Create and manage execution plans for complex tasks
2. Execute steps sequentially with validation
3. Adapt plans based on intermediate results
4. Track progress and provide detailed feedback
"""

from typing import Optional, Dict, Any, List, Tuple, Iterator, AsyncIterator, Pattern, cast
import json
from dataclasses import dataclass, field
import logging
from datetime import datetime
import re
from functools import lru_cache

from agno.agent import Agent, AgentMemory, RunResponse, Message
from agno.knowledge import AgentKnowledge
from agno.memory.manager import MemoryManager
from agno.memory.classifier import MemoryClassifier
from agno.memory.summarizer import MemorySummarizer
from agno.exceptions import AgnoError
from agno.models.base import Model
from config.model_config import get_embedder, get_model
from config.config import config
from db.factory import (
    get_memory_db,
    get_session_db,
    get_vector_db
)
from agent.tools.plan_tool import PlanTool, get_plan_tool
from agent.tools.task_manager_tool import TaskManagerTool, get_task_manager_tool
from agent.tools.validation_tool import ValidationAgentTool

from agent.task_types import TaskStatus, TaskStep, TaskResult, ValidationResponse
from agent.prompts.task_planner_prompt import (
    get_task_planner_instructions,
    get_task_planner_system_message
)


# Pre-compile regex patterns for better performance
VALIDATION_PATTERNS = {
    'state_analysis': re.compile(r'<state_analysis>\s*(.*?)\s*</state_analysis>', re.DOTALL),
    'progress_evaluation': re.compile(r'<progress_evaluation>\s*(.*?)\s*</progress_evaluation>', re.DOTALL),
    'challenges': re.compile(r'<challenges>\s*(.*?)\s*</challenges>', re.DOTALL),
    'next_step': re.compile(r'<next_step>\s*(.*?)\s*</next_step>', re.DOTALL),
    'reasoning': re.compile(r'<reasoning>\s*(.*?)\s*</reasoning>', re.DOTALL)
}


class TaskPlannerAgent:
    """Main agent that orchestrates planning, execution, and validation of complex tasks."""
    
    def __init__(
        self,
        model_id: str = "alibaba:qwen-max",
        embedder_id: Optional[str] = None,
        user_id: Optional[str] = None,
        session_id: Optional[str] = None,
        debug_mode: bool = True,
        config: Optional[Dict[str, Any]] = None,
        max_retries: int = 2,
        plan_model_id: str = "alibaba:qwen-max",
    ):
        """Initialize the TaskPlannerAgent with required components.
        
        Args:
            model_id: Identifier for the LLM to use
            embedder_id: Optional identifier for the embedding model
            user_id: Optional user identifier
            session_id: Optional session identifier
            debug_mode: Whether to enable debug logging
            config: Configuration dictionary with knowledge, memory, and tools
            max_retries: Maximum number of retries for failed steps
            valid_step: Whether to validate each step
            plan_model_id: Model ID to use for the plan tool
        """
        self.max_retries = max_retries
        self.logger = logging.getLogger(__name__)
        self.user_id = user_id
        self.session_id = session_id
        
        # Initialize base components
        try:
            if config is None:
                raise ValueError("Config dictionary is required")
                
            model = get_model(model_id)
            session_db = get_session_db()
            
            # Extract configuration components
            knowledge_base = config.get('knowledge', None)
            memory = config.get('memory', None)
            agent_tools = config.get('tools', [])
            
            # Ensure agent_tools is a list
            if isinstance(agent_tools, dict):
                agent_tools = [agent_tools]
            elif not isinstance(agent_tools, list):
                agent_tools = []
            
            if not all([knowledge_base, memory]):
                self.logger.warning("Some configuration components are missing")
            
            # Add PlanTool and TaskManagerTool to the tools list if not already present
            plan_tool = None
            task_manager_tool = None
            validation_tool = None
            enhanced_search_tool = None
            
            # Check if tools are already in the list
            for tool in agent_tools:
                if isinstance(tool, PlanTool):
                    plan_tool = tool
                elif isinstance(tool, TaskManagerTool):
                    task_manager_tool = tool
                elif isinstance(tool, ValidationAgentTool):
                    validation_tool = tool

            
            # Create tools if not found
            if not plan_tool:
                plan_tool = get_plan_tool(model_id=plan_model_id or model_id, tools=agent_tools)
                agent_tools.append(plan_tool)
                
            if not task_manager_tool:
                task_manager_tool = get_task_manager_tool(max_retries=max_retries)
                agent_tools.append(task_manager_tool)
            
            
            
            # Store references to the tools
            self.plan_tool = plan_tool
            self.task_manager_tool = task_manager_tool
       
                
            # Create the main agent
           
            
            self.agent = Agent(
                user_id=user_id,
                session_id=session_id,
                model=model,
                storage=session_db,
                knowledge=knowledge_base,
                memory=memory,
                tools=agent_tools,
                debug_mode=debug_mode,
                markdown=True,
                name="task_planner_agent",
                description=get_task_planner_system_message(),
                instructions=get_task_planner_instructions(),
                tool_call_limit=25,
                show_tool_calls=False,
                add_history_to_messages=True,
                add_datetime_to_instructions=True,
                num_history_responses=5,
                stream=False,
            )

            
            
            self.current_plan: List[TaskStep] = []
            self.current_step_index: int = 0
            self.model = model
            # 添加取消标志
            self.is_cancelled = False
          
        except Exception as e:
            self.logger.error(f"Failed to initialize TaskPlannerAgent: {str(e)}")
            raise

 

    def get_step_status(self, step_content: str) -> Tuple[TaskStatus, Optional[str]]:
        """Determine the status of a step based on its content.
        
        Args:
            step_content: The content returned from executing a step
            
        Returns:
            Tuple[TaskStatus, Optional[str]]: The determined status of the step and an error message if applicable
        """
        # Check for explicit DONE marker (both old and new formats)
        if "**DONE**" in step_content:
            self.logger.info("Task completed: Found formatted DONE marker")
            return TaskStatus.DONE, None
        elif "DONE" in step_content.upper():
            self.logger.info("Task completed: Found simple DONE marker")
            return TaskStatus.DONE, None
            
        # Check for explicit ERROR marker
        error_match = re.search(r'\*\*ERROR:\s*([^*]+)\*\*', step_content)
        if error_match:
            error_message = error_match.group(1).strip()
            self.logger.warning(f"Step error detected (formatted): {error_message}")
            return TaskStatus.ERROR, error_message
            
        # Check for other error indicators
        error_indicators = [
            "ERROR", "FAILED", "EXCEPTION", "UNABLE TO", 
            "CANNOT COMPLETE", "COULD NOT", "FAILURE"
        ]
        
        for indicator in error_indicators:
            if indicator in step_content.upper():
                error_message = f"Step error detected: {indicator}"
                self.logger.warning(error_message)
                return TaskStatus.ERROR, error_message
                
        # If no explicit markers, assume the step is executing
        return TaskStatus.EXECUTING, None

    def run(self, query: str, stream: bool = False) -> Iterator[RunResponse]:
        """Main method to execute a complete task.
        
        Args:
            query: The user's task request
            stream: Whether to stream responses
            
        Returns:
            Iterator of RunResponse objects with execution results
        """
        try:
            # 重置取消标志
            self.is_cancelled = False
          
            create_task_prompt = query
            for response in self.agent.run(create_task_prompt, stream=True, stream_intermediate_steps=True):
                # 检查是否已取消
                if self.is_cancelled:
                    yield RunResponse(content="Task cancelled by user", content_type="text", event="RunResponse")
                    return
                print(response.event)
                yield response
                # Try to extract task_id from the response

            ## resolve the task status from the task_manager_tool
            task_status = self.task_manager_tool.get_task_status()
            if task_status == TaskStatus.DONE:
                yield RunResponse(content="Task completed", content_type="text", event="RunResponse")
                return
            
            
        except Exception as e:
            
            yield RunResponse(
                content= f"Failed to create task: {str(e)}",
                content_type="error",
                event="error"
            )

    def reset_state(self) -> None:
        """Reset the agent's state for a new task."""
        self.current_plan = []
        self.current_step_index = 0
        # Also clear any cached data
        self._parse_validation_response.cache_clear()

    @lru_cache(maxsize=32)
    def _parse_validation_response(self, response_content: str) -> ValidationResponse:
        """Parse the validation response format.
        
        Args:
            response_content: The raw response string containing the validation sections
            
        Returns:
            ValidationResponse object containing parsed data
        """
        try:
            # Extract content between tags using pre-compiled regex patterns
            matches = {
                key: pattern.search(response_content) 
                for key, pattern in VALIDATION_PATTERNS.items()
            }
            
            # Check if all required sections are present
            missing = [key for key, match in matches.items() if not match]
            if missing:
                raise ValueError(f"Missing required sections in validation response: {', '.join(missing)}")
                
            # Extract and return the validation response
            return ValidationResponse(
                state_analysis=matches['state_analysis'].group(1).strip(),
                progress_evaluation=matches['progress_evaluation'].group(1).strip(),
                challenges=matches['challenges'].group(1).strip(),
                next_step=matches['next_step'].group(1).strip(),
                reasoning=matches['reasoning'].group(1).strip()
            )
            
        except Exception as e:
            self.logger.error(f"Failed to parse validation response: {str(e)}")
            self.logger.error(f"Raw response content: {response_content}")
            raise ValueError(f"Failed to parse validation response: {str(e)}")

    def cancel(self) -> bool:
        """取消正在执行的任务。
        
        Returns:
            bool: 是否成功取消任务
        """
        self.logger.info("Cancelling task execution")
        self.is_cancelled = True
        
        # 如果任务管理器存在，将任务标记为失败
        if hasattr(self, 'task_manager_tool'):
            try:
                self.task_manager_tool.fail_task("Task cancelled by user")
            except Exception as e:
                self.logger.error(f"Error marking task as failed: {str(e)}")
        
        # 重置状态
        self.reset_state()
        
        return True


def get_task_planner_agent(
    model_id: str = "alibaba:qwen-max",
    embedder_id: Optional[str] = None,
    user_id: Optional[str] = None,
    session_id: Optional[str] = None,
    debug_mode: bool = True,
    config: Optional[Dict[str, Any]] = None,
    max_retries: int = 2,
    plan_model_id: str = "alibaba:qwen-max",
) -> TaskPlannerAgent:
    """Factory function to create a TaskPlannerAgent with EnhancedSearchTools by default.
    
    Args:
        model_id: ID of the model to use
        embedder_id: ID of the embedder to use (optional)
        user_id: User ID for the agent (optional)
        session_id: Session ID for the agent (optional)
        debug_mode: Whether to enable debug mode (default: True)
        config: Configuration dictionary (optional)
        max_retries: Maximum number of retry attempts for failed tasks
        plan_model_id: ID of the model to use for planning (optional)
        
    Returns:
        Configured TaskPlannerAgent instance
    """
    # Initialize config if not provided
    if config is None:
        config = {}
    
    # Ensure tools is a list
    if 'tools' not in config:
        config['tools'] = []
    
    # Create the TaskPlannerAgent
    return TaskPlannerAgent(
        model_id=model_id,
        embedder_id=embedder_id,
        user_id=user_id,
        session_id=session_id,
        debug_mode=debug_mode,
        config=config,
        max_retries=max_retries,
        plan_model_id=plan_model_id,
    ) 