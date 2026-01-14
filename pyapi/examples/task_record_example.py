"""Example script demonstrating how to use TaskRecordService."""

import asyncio
from service.task_record_service import TaskRecordService

async def main():
    # Initialize service
    service = TaskRecordService()
    
    # Example task query
    query = """Research the latest developments in AI chip technology, focusing on NVIDIA and AMD's 
    recent announcements, and create a summary of their market competition"""
    
    try:
        # Create a new task
        task_response = await service.create_task(
            query=query,
            user_id="example_user",
            debug_mode=True
        )
        print(f"Created task: {task_response.task_id}")
        
        # Execute the task and stream results
        print("\nExecuting task...")
        async for response in service.execute_task(
            task_id=task_response.task_id,
            query=query,
            user_id="example_user"
        ):
            # Print streaming results
            if response["content_type"] == "error":
                print(f"\nError: {response['content']}")
            else:
                print(response["content"], end="", flush=True)
                
        # Get final task status
        final_status = await service.get_task_status(task_response.task_id)
        print(f"\n\nFinal task status: {final_status.status}")
        
        if final_status.result:
            print("\nTask result:")
            print(final_status.result)
            
        # List user's tasks
        print("\nUser's task history:")
        tasks = await service.list_user_tasks("example_user", limit=5)
        for task in tasks:
            print(f"- Task {task.task_id}: {task.status}")
            
    except Exception as e:
        print(f"Error: {str(e)}")

if __name__ == "__main__":
    asyncio.run(main()) 