"""🤖 Agentic RAG Agent - Your AI Knowledge Assistant!

This application provides a FastAPI server that exposes agent-related functionality through REST APIs.
It supports both the playground interface and structured API endpoints.
"""
import asyncio
from api_rpc.service_rpc import run_rpc_server

if __name__ == "__main__":
    asyncio.run(run_rpc_server())
