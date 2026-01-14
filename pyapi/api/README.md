# FastAPI Implementation for Agentic RAG

This directory contains the FastAPI implementation of the Agentic RAG service. It provides the same functionality as the RPC service but using REST API endpoints.

## Structure

The API is organized into the following components:

- **Routers**: Contains the API endpoints for each feature area (chat, session, document, plan)
- **Dependencies**: Contains dependency injection functions for services
- **Service API**: Main entry point for the FastAPI application

## Endpoints

### Chat

- `POST /chat/stream`: Stream chat responses
- `POST /chat/cancel`: Cancel an active chat task
- `POST /chat/history`: Get chat history for a user/session

### Session

- `POST /session/create`: Create a new session for a user
- `POST /session/get`: Get session details by ID
- `POST /session/delete`: Delete a session by ID
- `POST /session/list`: List all sessions for a user
- `POST /session/rename`: Rename a session

### Document

- `POST /document/add`: Add a document to the knowledge base
- `POST /document/delete`: Delete a document from the knowledge base
- `POST /document/clear`: Clear all documents for a user
- `POST /document/exists`: Check if a document exists
- `POST /document/update`: Update a document in the knowledge base
- `POST /document/search`: Search for documents in the knowledge base

### Plan

- `POST /plan/create`: Create a plan for a task

## Usage

To run the FastAPI server:

```python
from api.service_api import run_api_server

run_api_server(host="0.0.0.0", port=8000)
```

## API Documentation

When the server is running, you can access the API documentation at:

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc` 