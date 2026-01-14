"""Validation Tool - A tool for validating task progress

This tool allows validating task progress using an agent.
It leverages the agent's capabilities to analyze task execution results.
"""

import json
import logging
import re
from typing import Optional, Dict, Any, List, Iterator, Union
from dataclasses import dataclass

from agno.tools import Toolkit
from agno.agent import Agent, RunResponse, Message
from agno.utils.log import logger
from agno.models.base import Model
from config.model_config import get_model
from agent.prompts.task_planner_prompt import  format_prompt

# Pre-compile regex patterns for better performance
VALIDATION_PATTERNS = {
    'state_analysis': re.compile(r'<state_analysis>\s*(.*?)\s*</state_analysis>', re.DOTALL),
    'progress_evaluation': re.compile(r'<progress_evaluation>\s*(.*?)\s*</progress_evaluation>', re.DOTALL),
    'challenges': re.compile(r'<challenges>\s*(.*?)\s*</challenges>', re.DOTALL),
    'next_step': re.compile(r'<next_step>\s*(.*?)\s*</next_step>', re.DOTALL),
    'reasoning': re.compile(r'<reasoning>\s*(.*?)\s*</reasoning>', re.DOTALL)
}

class ValidationAgentTool(Toolkit):
    """
    A tool for validating task progress using an internal agent.
    
    This tool allows validating the current progress of a task and determining next steps.
    
    Args:
        model_id: The model ID to use for the agent (format: "provider:model")
        user_id: Optional user identifier
        session_id: Optional session identifier
        debug_mode: Whether to enable debug logging
    """
    
    def __init__(
        self,
        model_id: str = "ollama:qwen2.5:7b",
        user_id: Optional[str] = None,
        session_id: Optional[str] = None,
        debug_mode: bool = True,
    ):
        super().__init__(name="validation_tool")
        
        self.logger = logging.getLogger(__name__)
        
        try:
            # Get the model
            self.model = get_model(model_id)
            
            # Create the agent internally
            agent_settings = {
                "user_id": user_id,
                "session_id": session_id,
                "model": self.model,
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
            
            # Register the tool methods
            self.register(self.validate_progress)
            
        except Exception as e:
            self.logger.error(f"Failed to initialize ValidationAgentTool: {str(e)}")
            raise
            
    def validate_progress(self, context: str) -> str:
        """
        Validate the current progress and determine next steps.
        
        Args:
            context: The context information about the current task state
            
        Returns:
            Structured analysis of the current state and next steps
        """
        try:
            # Use the prompt template from the prompts module
            prompt = format_prompt(
                "validation", 
                task_description="Task execution", 
                current_step="Current step", 
                step_result=context
            )
            
            # Run the agent to generate the validation
            response_iterator = self.agent.run(prompt)
            response_content = ""
            
            # Collect the response content
            for response in response_iterator:
                if response.content:
                    response_content += response.content
            
            return response_content
            
        except Exception as e:
            error_msg = f"Failed to validate progress: {str(e)}"
            self.logger.error(error_msg)
            return error_msg

def get_validation_tool(
    model_id: str = "ollama:qwen2.5:7b",
    user_id: Optional[str] = None,
    session_id: Optional[str] = None,
    debug_mode: bool = True,
) -> ValidationAgentTool:
    """
    Factory function to create and configure a ValidationAgentTool.
    
    Args:
        model_id: The model ID to use for the agent (format: "provider:model")
        user_id: Optional user identifier
        session_id: Optional session identifier
        debug_mode: Whether to enable debug logging
        
    Returns:
        Configured ValidationAgentTool instance
    """
    return ValidationAgentTool(
        model_id=model_id,
        user_id=user_id,
        session_id=session_id,
        debug_mode=debug_mode,
    ) 