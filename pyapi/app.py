"""🤖 Agentic RAG Agent - Your AI Knowledge Assistant!

This application provides a FastAPI server that exposes agent-related functionality through REST APIs.
It supports both the playground interface and structured API endpoints.
"""
import asyncio
import os
from api.service_api import run_api_server

# Initialize storage paths
current_dir = os.getcwd()
STORAGE_DIR = os.path.normpath(os.path.join(current_dir, "./storage"))
os.makedirs(STORAGE_DIR, exist_ok=True)


if __name__ == "__main__":
    try:
        # Use direct function call instead of asyncio.run to avoid event loop issues
        run_api_server()
    except KeyboardInterrupt:
        print("Shutting down gracefully...")
