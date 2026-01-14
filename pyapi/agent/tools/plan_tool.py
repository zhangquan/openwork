"""Plan Tool - A tool for creating plans using an agent

This tool allows creating plans using a provided agent instance.
It leverages the agent's capabilities to generate structured plans.
"""

import json
import logging
from typing import Optional, Dict, Any, List, Iterator, Union
from dataclasses import dataclass

from agno.tools import Toolkit
from agno.agent import Agent, RunResponse, Message
from agno.utils.log import logger
from agno.models.base import Model
from config.model_config import get_model



class PlanTool(Toolkit):
    """
    A tool for creating plans using an internal agent.
    
    This tool allows creating a plan for a given task using an internally created agent.
    
    Args:
        model_id: The model ID to use for the agent (format: "provider:model")
        max_steps: Maximum number of steps allowed in a plan
    """
    
    def __init__(
        self,
        model_id: str = "ollama:qwen2.5:7b",
        tools: Optional[List[str]] = None
    ):
        super().__init__(name="plan_tool")
        
        # Create the agent internally
        self.model = get_model(model_id)
        self.agent = Agent(
            name="plan_agent",
            model=self.model,
            description="A specialized agent for creating detailed plans.",
            instructions=[
                "Create a detailed step-by-step plan to accomplish the following task.",
                "For each step, provide: 1. A clear, actionable description 2. Expected outcome or success criteria",
                "Format your response as a numbered list with each step clearly defined.",
                "Limit the plan to essential steps only, with a maximum of 10 steps.",
                '制定的规划需要使用现有的工具能够完成，不要使用和规划不支持的工具'
                '只负责制定规划，不要执行规划，不要调用任何工具'
            ],
            markdown=True,
            tools=tools
        )

        # Register the tool methods
        self.register(self.create_plan)
    
    def create_plan(self, task: str) -> str:
        """
        Create a plan for the given task using the agent.
        
        Args:
            task: The task description to create a plan for
            
        Returns:
            JSON string with the created plan
        """
       
        
        # Create a user message with the task
        user_message = f"Task: {task}\n\nPlease create a detailed plan to accomplish this task."
        
        # Run the agent to generate the plan
        try:
           
           
            # Get the agent's response
            response_iterator = self.agent.run(user_message, stream=True, stream_intermediate_steps=True)
            response_content = ""
            
            # Collect the response content
            for response in response_iterator:
                if response.content:
                    response_content += response.content
            
            # Parse the plan from the response
            return response_content
            
        except Exception as e:
            return f"Failed to create plan: {str(e)}"
    
def get_plan_tool(
    model_id: str = "ollama:qwen2.5:7b",
    tools: Optional[List[str]] = None
) -> PlanTool:
    """
    Factory function to create and configure a PlanTool.
    
    Args:
        model_id: The model ID to use for the agent (format: "provider:model")
        
    Returns:
        Configured PlanTool instance
    """
    return PlanTool(model_id=model_id, tools=tools)
      