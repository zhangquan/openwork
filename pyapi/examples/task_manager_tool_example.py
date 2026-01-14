"""Example script demonstrating how to use TaskManagerTool with an agent.

This example shows:
1. How to create and initialize a task
2. How to update task progress
3. How to handle task completion
4. How to handle task errors and retries
"""

import asyncio
import json
import logging
from typing import Dict, Any, Optional

from agent.tools.task_manager_tool import get_task_manager_tool
from agent.task_planner_agent import get_task_planner_agent

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

async def run_task_manager_example(query: str, user_id: str = "example_user"):
    """
    Run an example task using TaskManagerTool.
    
    Args:
        query: The task query to execute
        user_id: User identifier
    """
    # Initialize the task manager tool using the factory function
    task_manager = get_task_manager_tool(max_retries=2, auto_retry=True)
    
    # Create a new task
    logger.info(f"Creating task for query: {query}")
    task_response_json = task_manager.create_task(
        query=query,
        user_id=user_id
    )
    task_response = json.loads(task_response_json)
    
    task_id = task_response["task_id"]
    logger.info(f"Created task with ID: {task_id}")
    
    try:
        # Simulate task execution with progress updates
        logger.info("Starting task execution...")
        
        # Update progress to 25%
        progress_response = task_manager.update_task_progress(
            task_id=task_id,
            progress=25,
            step_description="Initialized task and preparing resources"
        )
        logger.info(f"Progress update (25%): {progress_response}")
        await asyncio.sleep(1)  # Simulate work
        
        # Update progress to 50%
        progress_response = task_manager.update_task_progress(
            task_id=task_id,
            progress=50,
            step_description="Processing data and analyzing results",
            step_result={"data_points": 150, "analysis_complete": True}
        )
        logger.info(f"Progress update (50%): {progress_response}")
        await asyncio.sleep(1)  # Simulate work
        
        # Simulate an error and retry
        logger.info("Simulating an error condition...")
        error_response = task_manager.fail_task(
            task_id=task_id,
            error="Temporary connection error occurred",
            partial_result={"processed_items": 75}
        )
        logger.info(f"Error response: {error_response}")
        
        # Retry the task
        logger.info("Retrying the task...")
        retry_response = task_manager.retry_task(
            task_id=task_id,
            retry_reason="Connection restored, retrying operation"
        )
        logger.info(f"Retry response: {retry_response}")
        await asyncio.sleep(1)  # Simulate work
        
        # Update progress to 75%
        progress_response = task_manager.update_task_progress(
            task_id=task_id,
            progress=75,
            step_description="Finalizing results after recovery",
            step_result={"recovery_successful": True}
        )
        logger.info(f"Progress update (75%): {progress_response}")
        await asyncio.sleep(1)  # Simulate work
        
        # Complete the task successfully
        logger.info("Completing the task...")
        completion_response = task_manager.complete_task(
            task_id=task_id,
            result={"final_output": "Task completed with all objectives met"},
            summary="Successfully processed the request with one retry"
        )
        logger.info(f"Completion response: {completion_response}")
        
        # Get final task status
        status_response = task_manager.get_task_status(task_id)
        logger.info(f"Final task status: {status_response}")
        
    except Exception as e:
        logger.error(f"Error during task execution: {str(e)}")
        # Mark task as failed if an exception occurs
        task_manager.fail_task(
            task_id=task_id,
            error=f"Unhandled exception: {str(e)}"
        )

async def run_agent_with_task_manager(query: str, user_id: str = "example_user"):
    """
    Run a task using TaskPlannerAgent with TaskManagerTool.
    
    Args:
        query: The task query to execute
        user_id: User identifier
    """
    # Initialize the task manager tool using the factory function
    task_manager = get_task_manager_tool(max_retries=2, auto_retry=True)
    
    # Create a new task
    logger.info(f"Creating task for query: {query}")
    task_response_json = task_manager.create_task(
        query=query,
        user_id=user_id
    )
    task_response = json.loads(task_response_json)
    
    task_id = task_response["task_id"]
    logger.info(f"Created task with ID: {task_id}")
    
    # Create agent with task manager tool
    agent = get_task_planner_agent(
        user_id=user_id,
        session_id=task_id,
        debug_mode=True,
        config={
            "tools": [task_manager]
        }
    )
    
    try:
        # Execute the task with the agent
        logger.info(f"Executing task with agent: {query}")
        
        # Update initial progress
        task_manager.update_task_progress(
            task_id=task_id,
            progress=10,
            step_description="Task started with agent"
        )
        
        # Run the agent
        async for response in agent.run(query, stream=True):
            # Log agent responses
            if response.content:
                logger.info(f"Agent response: {response.content[:100]}...")
                
            # Update task progress based on agent events
            if response.event == "error":
                task_manager.fail_task(
                    task_id=task_id,
                    error=response.content
                )
            elif response.event == "complete":
                task_manager.complete_task(
                    task_id=task_id,
                    result={"final_response": response.content},
                    summary="Task completed by agent"
                )
        
        # Get final task status
        status_response = task_manager.get_task_status(task_id)
        logger.info(f"Final task status: {status_response}")
        
    except Exception as e:
        logger.error(f"Error during agent execution: {str(e)}")
        # Mark task as failed if an exception occurs
        task_manager.fail_task(
            task_id=task_id,
            error=f"Unhandled exception: {str(e)}"
        )

if __name__ == "__main__":
    # Example tasks
    example_tasks = [
        "Summarize the latest news about artificial intelligence",
        "Create a list of the top 5 programming languages in 2023",
        "Find information about climate change solutions"
    ]
    
    # Run the standalone example
    asyncio.run(run_task_manager_example(example_tasks[0]))
    
    # Run the agent example
    # Uncomment to run with agent
    # asyncio.run(run_agent_with_task_manager(example_tasks[1])) 