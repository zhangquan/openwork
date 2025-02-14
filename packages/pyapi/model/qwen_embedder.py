from typing import List, Optional
from agno.embedder.openai import OpenAIEmbedder
from dashscope import MultiModalEmbedding
from http import HTTPStatus
import os

class QwenEmbedder(OpenAIEmbedder):
    """Qwen embedder implementation that inherits from OpenAIEmbedder."""
    
    name = "qwen"
    provider = "alibaba"
    
    def __init__(self, id: str = "multimodal-embedding-v1", dimensions: int = 1536):
        """Initialize Qwen embedder.
        
        Args:
            id: Model ID to use for embeddings
            dimensions: Dimension of embeddings
            
        Raises:
            ValueError: If QWEN_API_KEY environment variable is not set
        """
        super().__init__(id=id, dimensions=dimensions)
        self.api_key = os.getenv("QWEN_API_KEY")
        if not self.api_key:
            raise ValueError("QWEN_API_KEY environment variable is not set")
    
    async def embed(self, texts: List[str]) -> List[List[float]]:
        """Generate embeddings for a list of texts using Qwen's multimodal embedding model.
        
        Args:
            texts: List of texts to generate embeddings for
            
        Returns:
            List of embedding vectors
            
        Raises:
            Exception: If the API call fails
        """
        embeddings = []
        
        for text in texts:
            # Format input for Qwen API
            input_data = [{'text': text}]
            
            # Call Qwen embedding API
            response = MultiModalEmbedding.call(
                model=self.id,
                input=input_data,
                api_key=self.api_key
            )
            
            # Check response status and extract embeddings
            if response.status_code == HTTPStatus.OK:
                # Extract embedding from response
                embedding = response.output['embeddings'][0]
                embeddings.append(embedding)
            else:
                raise Exception(f"Failed to generate embedding: {response.message}")
        
        return embeddings 