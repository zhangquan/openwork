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
from enum import Enum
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
from agent.prompts.task_planner_prompt import format_prompt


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


# Pre-compile regex patterns for better performance
VALIDATION_PATTERNS = {
    'state_analysis': re.compile(r'<state_analysis>\s*(.*?)\s*</state_analysis>', re.DOTALL),
    'progress_evaluation': re.compile(r'<progress_evaluation>\s*(.*?)\s*</progress_evaluation>', re.DOTALL),
    'challenges': re.compile(r'<challenges>\s*(.*?)\s*</challenges>', re.DOTALL),
    'next_step': re.compile(r'<next_step>\s*(.*?)\s*</next_step>', re.DOTALL),
    'reasoning': re.compile(r'<reasoning>\s*(.*?)\s*</reasoning>', re.DOTALL)
}


class PlannerAgent:
    """Independent agent responsible for task planning."""
    
    def __init__(
        self,
        model: Model,
        user_id: Optional[str] = None,
        session_id: Optional[str] = None,
        debug_mode: bool = True,
    ):
        self.logger = logging.getLogger(__name__)
        
        try:
            # Create the agent directly instead of using the factory
            agent_settings = {
                "user_id": user_id,
                "session_id": session_id,
                "model": model,
                "debug_mode": debug_mode,
                "markdown": True,
                "name": "planner_agent",
                "description": "You are a planning agent that helps break down tasks into smaller steps. Keep your responses concise and focused on actionable insights.",
                "instructions": [
                    "Focus on creating logical, sequential plans that are easy to follow.",
                    "Consider dependencies between steps.",
                    "Do not execute any steps - your role is purely planning."
                ],
                "stream": False,
            }
            
            self.agent = Agent(**agent_settings)
            
        except Exception as e:
            self.logger.error(f"Failed to initialize PlannerAgent: {str(e)}")
            raise
            
    def create_plan(self, query: str) -> Iterator[RunResponse]:
        """Create a detailed execution plan for the given task."""
        try:
            prompt = f"""
            Create a detailed execution plan for the following task:
            {query}
            """
            
            return self.agent.run(prompt, stream=True)
            
        except Exception as e:
            self.logger.error(f"Failed to create plan: {str(e)}")
            raise


class ValidationAgent:
    """Independent agent responsible for task validation."""
    
    def __init__(
        self,
        model: Model,
        user_id: Optional[str] = None,
        session_id: Optional[str] = None,
        debug_mode: bool = True,
    ):
        self.logger = logging.getLogger(__name__)
        
        try:
            # Create the agent directly instead of using the factory
            agent_settings = {
                "user_id": user_id,
                "session_id": session_id,
                "model": model,
                "debug_mode": debug_mode,
                "markdown": True,
                "name": "validator_agent",
                "description": "Specialized agent for validating task execution progress and planning next steps.",
                "instructions": [
                    "You are a specialized validation agent that analyzes task execution results.",
                    "Focus on evaluating progress, identifying challenges, and determining next steps.",
                    "Provide clear, structured analysis of the current state.",
                    "Be precise in progress evaluation.",
                    "Identify potential challenges and roadblocks.",
                    "Determine if the task is complete or needs further steps."
                ],
                "stream": False,
            }

            self.agent = Agent(**agent_settings)
            
        except Exception as e:
            self.logger.error(f"Failed to initialize ValidationAgent: {str(e)}")
            raise
            
    def validate_progress(self, messages: List[Message]) -> Iterator[RunResponse]:
        """Validate the current progress and determine next steps."""
        try:
            # Use the prompt template from the prompts module
            prompt = format_prompt(
                "validation", 
                task_description="Task execution", 
                current_step="Current step", 
                step_result="Review the conversation history to understand the current state"
            )
            
            return self.agent.run(prompt, messages=messages, stream=True)
            
        except Exception as e:
            self.logger.error(f"Failed to validate progress: {str(e)}")
            raise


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
        max_retries: int = 2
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
        """
        self.max_retries = max_retries
        self.logger = logging.getLogger(__name__)
        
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
            
            if not all([knowledge_base, memory, agent_tools]):
                self.logger.warning("Some configuration components are missing")
                
            # Create the execution agent
            agent_settings = {
                "user_id": user_id,
                "session_id": session_id,
                "model": model,
                "storage": session_db,
                "knowledge": knowledge_base,
                "memory": memory,
                "tools": agent_tools,
                "debug_mode": debug_mode,
                "markdown": True,
                "name": "task_executor_agent",
                "description": "You are a helpful assistant that accomplishes tasks step by step following the plan with tools.",
                "instructions": [
                    'You can use tools to help you execute steps of the task. Don\'t use tools that are not supported by the task.',
                    "You can skip a step if you think it's not necessary.",
                    'Don\'t ask the user to provide more information, just execute the task.',
                    'Use google search tool to get the latest information list, use crawl4ai tool to get the information details from the web url.',
                    'Use newspaper4k tool to get the latest news.',
                    'TASK COMPLETION: Use "DONE" as the last action as soon as the ultimate task is complete.',
                    "Don't use DONE before you are done with everything the user asked you, except you reach the last step of max_steps.",
                    'If you have to do something repeatedly, count inside "memory" how many times you have done it and how many remain.',
                    "Don't hallucinate actions.",
                    'Only execute one step at a time, don\'t execute multiple steps at once.',
                ],
                "tool_call_limit": 10,
                "show_tool_calls": True,
                "add_history_to_messages": True,
                "add_datetime_to_instructions": True,
                "num_history_responses": 5,
                "stream": False,
            }
            
            self.agent = Agent(**agent_settings)
            
            # Initialize the planner agent
            self.planner = PlannerAgent(
                model=model,
                user_id=user_id,
                session_id=session_id,
                debug_mode=debug_mode,
            )
            
            # Initialize the validator agent
            self.validator = ValidationAgent(
                model=model,
                user_id=user_id,
                session_id=session_id,
                debug_mode=debug_mode,
            )
            
            self.current_plan: List[TaskStep] = []
            self.current_step_index: int = 0
            self.model = model
            
        except Exception as e:
            self.logger.error(f"Failed to initialize TaskPlannerAgent: {str(e)}")
            raise

    def create_plan(self, query: str) -> Iterator[RunResponse]:
        """Create an execution plan based on the user's query using the independent planner agent."""
        return self.planner.create_plan(query)

    def execute_step(self, step: str) -> Iterator[RunResponse]:
        """Execute a single step and return the execution results.
        
        Args:
            step: The step description to execute
            
        Returns:
            Iterator of RunResponse objects with execution results
        """
        prompt = step or "Execute the next task, you can use tools to help you to execute the task if needed"
        return self.agent.run(prompt, stream=True)

    def validate_step_state(self, messages: List[Message]) -> Iterator[RunResponse]:
        """Validate the results of a step execution using an independent validation agent.
        
        Args:
            messages: List of messages containing the execution history
            
        Returns:
            Iterator of RunResponse objects with validation results
        """
        try:
            # Convert messages to list if needed
            message_list = list(messages) if hasattr(messages, '__iter__') else []
            
            # Use the validator agent to analyze progress
            return self.validator.validate_progress(message_list)
            
        except Exception as e:
            self.logger.error(f"Failed to validate step: {str(e)}")
            raise
    
    def simple_validate_step_state(self) -> Iterator[RunResponse]:
        """Simplified validation using the main agent instead of the validator agent."""
        return self.agent.run(
            "Simply analyze the results of the previous step. If all tasks are done, return DONE. "
            "If not, return the summary of next task to execute", 
            stream=True
        )

    def run(self, query: str, stream: bool = False) -> Iterator[RunResponse]:
        """Main method to execute a complete task.
        
        Args:
            query: The user's task request
            stream: Whether to stream responses
            
        Returns:
            Iterator of RunResponse objects with execution results
        """
        try:
            # Create initial plan   
            yield RunResponse(content="\n\n---\n### Creating Initial Plan\n---\n\n", content_type="text", event="message")
            plan = ''
            for response in self.create_plan(query):
                yield response
                plan += response.content
            
            yield RunResponse(content="\n\n", content_type="text", event="message")
            
            current_step = TaskStep(
                previous_step=None,
                description=f"""
                current task is: {query}
                following this plan: {plan}
                execute step by step;
                now let's begin the first step of the task
                """,
                status=TaskStatus.PLANNING
            )
            
            while True:
                # Execute current step
                yield RunResponse(content="\n\n---\n### Executing Step\n---\n\n", content_type="text", event="message")
                for response in self.execute_step(current_step.description):
                    yield response
                
                yield RunResponse(content="\n\n", content_type="text", event="message")
                    
                if current_step.status == TaskStatus.ERROR and current_step.retry_count < self.max_retries:
                    yield RunResponse(content="\n\n---\n### Retrying Step\n---\n\n", content_type="text", event="message")
                    current_step.retry_count += 1
                    current_step.status = TaskStatus.RETRYING
                    continue
                    
                # Validate step
                yield RunResponse(content="\n\n---\n### Progress Analysis\n---\n\n", content_type="text", event="message")
                
                # Get messages from the agent's run history
                run_messages = self.agent.get_run_messages().messages
                validation_response = self.validate_step_state(run_messages)
                validation_response_content = ''
                for response in validation_response:
                    validation_response_content += response.content
                
                # Parse the validation response
                try:
                    parsed_response = self._parse_validation_response(validation_response_content)
                    
                    # Output the validation analysis in a structured way
                    yield RunResponse(
                        content=f"**Current State:**\n{parsed_response.state_analysis}\n\n" +
                               f"**Progress:**\n{parsed_response.progress_evaluation}\n\n" +
                               f"**Challenges:**\n{parsed_response.challenges}\n\n" +
                               f"**Next Steps:**\n{parsed_response.next_step}\n\n" +
                               f"**Reasoning:**\n{parsed_response.reasoning}\n",
                        content_type="text",
                        event="message"
                    )
                    
                    # Update current step with validation results
                    current_step.validation = parsed_response.description
                    
                    # Check if we're done
                    if parsed_response.status == "DONE":
                        yield RunResponse(content="\n\n---\n### Task Completed\n---\n\n", content_type="text", event="message")
                        current_step.status = TaskStatus.DONE
                        break
                        
                    # Set up next step
                    current_step = TaskStep(
                        description=parsed_response.next_step,
                        status=TaskStatus.PLANNING,
                        previous_step=current_step.description
                    )
                        
                except ValueError as e:
                    self.logger.error(f"Validation response parsing failed: {str(e)}")
                    yield RunResponse(content="\n\n---\n### Error in Step\n---\n\n", content_type="text", event="message")
                    current_step.status = TaskStatus.ERROR
                    current_step.error = str(e)
                
                yield RunResponse(content="\n\n", content_type="text", event="message")
                
                if current_step.status == TaskStatus.ERROR:
                    if current_step.retry_count >= self.max_retries:
                        yield RunResponse(
                            content="\n\n---\n### Max Retries Exceeded\n---\n\n",
                            content_type="text",
                            event="message"
                        )
                        yield RunResponse(
                            content=f"Failed at step: {current_step.description}",
                            content_type="error",
                            event="error"
                        )
                        return
                    current_step.retry_count += 1
                    current_step.status = TaskStatus.RETRYING
                    continue
            
            # Generate final summary
            yield RunResponse(content="\n\n---\n### Final Summary\n---\n\n", content_type="text", event="message")
            for response in self.agent.run(f"Create a final summary of the completed task: {query}", stream=True):
                yield response
            
            yield RunResponse(content="\n\n", content_type="text", event="message")
            
        except Exception as e:
            error_msg = f"\n\n---\n### Error Occurred\n---\n\nError executing task: {str(e)}"
            self.logger.error(error_msg)
            yield RunResponse(
                content=error_msg,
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


def get_task_planner_agent(
    model_id: str = "alibaba:qwen-max",
    embedder_id: Optional[str] = None,
    user_id: Optional[str] = None,
    session_id: Optional[str] = None,
    debug_mode: bool = True,
    config: Optional[Dict[str, Any]] = None,
    max_retries: int = 2
) -> TaskPlannerAgent:
    """Factory function to create a new TaskPlannerAgent instance.
    
    Args:
        model_id: Identifier for the LLM to use
        embedder_id: Optional identifier for the embedding model
        user_id: Optional user identifier
        session_id: Optional session identifier
        debug_mode: Whether to enable debug logging
        config: Configuration dictionary with knowledge, memory, and tools
        max_retries: Maximum number of retries for failed steps
        
    Returns:
        TaskPlannerAgent: Configured TaskPlannerAgent instance
    """
    # Validate and normalize config
    if config is None:
        config = {
            'knowledge': None,
            'memory': None,
            'tools': None
        }
    elif not isinstance(config, dict):
        raise ValueError("Config must be a dictionary")
    
    # Create and return the TaskPlannerAgent instance
    return TaskPlannerAgent(
        model_id=model_id,
        embedder_id=embedder_id,
        user_id=user_id,
        session_id=session_id,
        debug_mode=debug_mode,
        config=config,
        max_retries=max_retries
    ) 