"""🤖 Agentic RAG Agent - Your AI Knowledge Assistant!

This advanced example shows how to build a sophisticated RAG (Retrieval Augmented Generation) system that
leverages vector search and LLMs to provide deep insights from any knowledge base.
"""

import os
from dotenv import load_dotenv
from pathlib import Path

# Load environment variables from .env file in project root
env_path = Path(__file__).resolve().parent.parent.parent / '.env'
load_dotenv(env_path)

from agno.playground import Playground

from agent.agentic_rag import get_agentic_rag_agent
from agno.playground import Playground, serve_playground_app


# Initialize model and embedder
model_id = "qwen:qwen-max"
embedder_id = "qwen:multimodal-embedding-v1"

# Initialize all databases with the embedder

# Create single agent instance
qwen_agent = get_agentic_rag_agent(
    model_id=model_id,
    embedder_id=embedder_id,
    debug_mode=True
)

# Create playground app with all agents
app = Playground( agents=[  qwen_agent ]).get_app()

if __name__ == "__main__":
    serve_playground_app("app:app", reload=True)
