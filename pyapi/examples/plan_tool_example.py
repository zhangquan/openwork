"""Example usage of the PlanTool

This example demonstrates how to use the PlanTool with different agent types.
"""

import asyncio
import json
from typing import Dict, Any, Optional

from agno.agent import Agent
from agent.tools import PlanTool
from agent.agent_factory import get_agent_by_config
from agent.task_planner_agent import get_task_planner_agent
from config.model_config import get_model


async def run_plan_tool_example(task: str, agent_type: str = "agentic_rag"):
    """
    Run an example of the PlanTool with the specified agent type.
    
    Args:
        task: The task to create a plan for
        agent_type: The type of agent to use (agentic_rag or task_planner)
    """
    print(f"Running PlanTool example with {agent_type} agent")
    print(f"Task: {task}")
    print("-" * 80)
    
    # Create the agent based on the specified type
    if agent_type == "task_planner":
        agent = get_task_planner_agent(
            model_id="alibaba:qwen-max",
            debug_mode=True
        )
    else:
        # Default to agentic_rag
        agent = get_agent_by_config(
            agent_type="agentic_rag",
            model_id="alibaba:qwen-max",
            debug_mode=True
        )
    
    # Create the PlanTool with the agent
    plan_tool = PlanTool(
        agent=agent,
        max_steps=5,
        auto_execute=False
    )
    
    # Create a plan
    print("Creating plan...")
    plan_result = plan_tool.create_plan(task)
    print(plan_result)
    print("-" * 80)
    
    # Get plan status
    print("Plan status:")
    status_result = plan_tool.get_plan_status()
    print(status_result)
    print("-" * 80)
    
    # Execute the first step
    print("Executing first step...")
    step_result = plan_tool.execute_step(1)
    print(step_result)
    print("-" * 80)
    
    # Get updated plan status
    print("Updated plan status:")
    status_result = plan_tool.get_plan_status()
    print(status_result)
    print("-" * 80)
    
    # Execute the entire plan
    print("Executing entire plan...")
    plan_execution_result = plan_tool.execute_plan()
    print(plan_execution_result)
    print("-" * 80)
    
    # Get final plan status
    print("Final plan status:")
    status_result = plan_tool.get_plan_status()
    print(status_result)
    print("-" * 80)
    
    # Reset the plan
    print("Resetting plan...")
    reset_result = plan_tool.reset_plan()
    print(reset_result)
    print("-" * 80)


def main():
    """Main entry point for the example"""
    # Example tasks
    tasks = [
        "Research and summarize the latest advancements in quantum computing",
        "Create a marketing plan for a new mobile application"
    ]
    
    # Run examples with different agent types
    for task in tasks:
        for agent_type in ["agentic_rag", "task_planner"]:
            asyncio.run(run_plan_tool_example(task, agent_type))
            print("\n" + "=" * 100 + "\n")


if __name__ == "__main__":
    main() 