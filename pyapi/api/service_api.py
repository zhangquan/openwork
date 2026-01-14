"""Service API for FastAPI application.

This module provides a FastAPI application that exposes the same functionality
as the RPC service, but using REST API endpoints.
"""
import os
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import uvicorn

# Create FastAPI app
app = FastAPI(
    title="Agentic RAG API",
    description="FastAPI server for Agentic RAG capabilities",
    version="1.0.0",
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Import routers
from api.routers.chat import router as chat_router
# from api.routers.session import router as session_router
from api.routers.document import router as document_router

# Include routers
app.include_router(chat_router, prefix="/api/chat", tags=["chat"])
# app.include_router(session_router, prefix="/session", tags=["session"])
app.include_router(document_router, prefix="/api/embed", tags=["document"])

@app.get("/")
async def root():
    """Root endpoint."""
    return {"message": "Welcome to Agentic RAG API"}

@app.exception_handler(Exception)
async def global_exception_handler(request, exc):
    """Global exception handler."""
    return JSONResponse(
        status_code=500,
        content={"message": f"An error occurred: {str(exc)}"},
    )

def run_api_server(host="0.0.0.0", port=8000):
    """Run the FastAPI server."""
    # Use uvicorn.run directly with app instance to avoid asyncio.run() issues
    uvicorn.run(app, host=host, port=port)

if __name__ == "__main__":
    run_api_server() 