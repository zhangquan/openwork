"""Plan Service - Service for creating plans

This service provides methods for creating plans using the PlanTool.
"""

from typing import Dict, Any, Optional, List
import json
import asyncio
from concurrent.futures import ThreadPoolExecutor

from agent.agent_factory import get_agent_by_config
from agent.tools import PlanTool

class PlanService:
    """Service for creating plans"""
    
    async def create_plan(
        self,
        task: str,
        user_id: str,
        agent_type: str = "agentic_rag",
        model_id: str = "alibaba:qwen-max",
        max_steps: int = 10,
        auto_execute: bool = False  # This parameter is ignored but kept for API compatibility
    ) -> Dict[str, Any]:
        """
        Create a plan for the given task.
        
        Args:
            task: The task to create a plan for
            user_id: The user ID
            agent_type: The type of agent to use
            model_id: The model ID to use
            max_steps: Maximum number of steps allowed in the plan
            auto_execute: This parameter is ignored but kept for API compatibility
            
        Returns:
            Dictionary with the operation result
        """
        try:
            # Create the agent
            agent = get_agent_by_config(
                agent_type=agent_type,
                model_id=model_id,
                user_id=user_id,
                debug_mode=True
            )
            
            # Create the PlanTool
            plan_tool = PlanTool(
                agent=agent,
                max_steps=max_steps
            )
            
            # Create the plan (this is a blocking operation, so we run it in a thread)
            with ThreadPoolExecutor() as executor:
                plan_result = await asyncio.get_event_loop().run_in_executor(
                    executor, plan_tool.create_plan, task
                )
            
            # Parse the JSON result
            result_data = json.loads(plan_result)
            
            return {
                "success": result_data.get("success", False),
                "message": "Plan created successfully" if result_data.get("success", False) else "Failed to create plan",
                "data": result_data
            }
        except Exception as e:
            return {
                "success": False,
                "error": f"Error creating plan: {str(e)}"
            } 