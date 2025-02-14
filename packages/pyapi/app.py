"""🤖 Agentic RAG Agent - Your AI Knowledge Assistant!

This application provides a FastAPI server that exposes agent-related functionality through REST APIs.
It supports both the playground interface and structured API endpoints.
"""

import os
from dotenv import load_dotenv
from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

# Load environment variables from .env file in project root
env_path = Path(__file__).resolve().parent.parent.parent / '.env'
load_dotenv(env_path)

from api.agent_api import router as agent_router
from api.session_api import router as session_router

# Create FastAPI application
app = FastAPI(
    title="Agentic RAG API",
    description="API for interacting with AI agents and knowledge bases",
    version="1.0.0"
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, replace with specific origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(agent_router)
app.include_router(session_router)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app:app", host="0.0.0.0", port=8000, reload=True)
