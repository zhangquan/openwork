import argparse
from langchain_ollama import ChatOllama
from fastapi import FastAPI, HTTPException
import logging
import uvicorn
from fastapi.middleware.cors import CORSMiddleware
import json
from fastapi.responses import StreamingResponse
from packages.pyapi.backup.utils import args


def SSEResponse(response):
    async def stream_generator():
            for chunk in response:
                data_chunk = json.dumps({'content':chunk.content},ensure_ascii=False)
                yield f"data:{data_chunk}\n\n"
    # return response
    return StreamingResponse(stream_generator(),media_type='text/event-stream')


def parse_args():
    parser = argparse.ArgumentParser(
        description="LightRAG FastAPI Server with separate working and input directories"
    )

    # Server configuration
    parser.add_argument(
        "--host", default="0.0.0.0", help="Server host (default: 0.0.0.0)"
    )
    parser.add_argument(
        "--port", type=int, default=9621, help="Server port (default: 9621)"
    )

    # Directory configuration
    parser.add_argument(
        "--working-dir",
        default="./.rag_storage",
        help="Working directory for RAG storage (default: ./.rag_storage)",
    )
    parser.add_argument(
        "--input-dir",
        default="./inputs",
        help="Directory containing input documents (default: ./inputs)",
    )

    # Model configuration
    parser.add_argument(
        "--model",
        default="gemma2:2b",
        help="LLM model name (default: gemma2:2b)",
    )
    parser.add_argument(
        "--embedding-model",
        default="nomic-embed-text",
        help="Embedding model name (default: nomic-embed-text)",
    )
    parser.add_argument(
        "--ollama-host",
        default="http://localhost:11434",
        help="Ollama host URL (default: http://localhost:11434)",
    )

    # RAG configuration
    parser.add_argument(
        "--max-async", type=int, default=4, help="Maximum async operations (default: 4)"
    )
    parser.add_argument(
        "--max-tokens",
        type=int,
        default=32768,
        help="Maximum token size (default: 32768)",
    )
    parser.add_argument(
        "--embedding-dim",
        type=int,
        default=768,
        help="Embedding dimensions (default: 768)",
    )
    parser.add_argument(
        "--max-embed-tokens",
        type=int,
        default=8192,
        help="Maximum embedding token size (default: 8192)",
    )

    # Logging configuration
    parser.add_argument(
        "--log-level",
        default="INFO",
        choices=["DEBUG", "INFO", "WARNING", "ERROR", "CRITICAL"],
        help="Logging level (default: INFO)",
    )

    return parser.parse_args()
