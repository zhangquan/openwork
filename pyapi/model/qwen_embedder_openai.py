from typing import List, Optional
from agno.embedder.openai import OpenAIEmbedder
# from dashscope import MultiModalEmbedding
# from http import HTTPStatus
import os
from dataclasses import dataclass

@dataclass
class QwenOpenAIEmbedder(OpenAIEmbedder):
    """Qwen embedder implementation that inherits from OpenAIEmbedder."""

    def __post_init__(self):
        self.name = "qwen-embedder-openai"
        self.provider = "alibaba"
        self.api_key = os.getenv("QWEN_API_KEY")
        self.base_url = "https://dashscope.aliyuncs.com/compatible-mode/v1"
        self.model = "text-embedding-v3"
        self.id = 'text-embedding-3'
        self.dimensions = 1024
