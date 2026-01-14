from typing import List, Optional, Tuple, Dict
from agno.embedder.base import Embedder
from dashscope import MultiModalEmbedding, TextEmbedding
from http import HTTPStatus
import os
from dataclasses import dataclass
import logging

logger = logging.getLogger(__name__)

@dataclass
class QwenEmbedder(Embedder):
    """Qwen embedder implementation that inherits from OpenAIEmbedder."""
    
    dimensions: Optional[int] = 1024
    api_key: Optional[str] = None
    id: Optional[str] = "text-embedding-v3"

    def __post_init__(self):
        """Initialize the embedder with API key."""
        self.api_key = os.getenv("QWEN_API_KEY")
        if not self.api_key:
            raise ValueError("QWEN_API_KEY environment variable not set")
    
    def _call_qwen_api(self, text: str) -> Tuple[List[float], Optional[Dict]]:
        """Common function to call Qwen API and get embeddings.
        
        Args:
            text: Text to generate embedding for
            
        Returns:
            Tuple containing:
                - List of floats representing the embedding vector
                - Optional dictionary containing usage information
                
        Raises:
            Exception: If the API call fails
        """
        if not text:
            return [], None
            
        
        
        try:

            if self.id == 'multimodal-embedding-v1':
                input_data = [{'text': text}]
                response = MultiModalEmbedding.call(
                    model=self.id,
                    input=input_data,
                    api_key=self.api_key
                )
            else:
                input_data = [text]
                response = TextEmbedding.call(
                    model=self.id,
                    input=input_data,
                    api_key=self.api_key
                )
            
            if response.status_code == HTTPStatus.OK:
                embedding = response.output['embeddings'][0]['embedding']
                return embedding, response.usage
            else:
                raise Exception(f"Failed to generate embedding: {response.message}")
        except Exception as e:
            raise Exception(f"Error calling Qwen embedding API: {str(e)}")
    
    async def embed(self, texts: List[str]) -> List[List[float]]:
        """Generate embeddings for a list of texts using Qwen's multimodal embedding model."""
        if not texts:
            return []
            
        embeddings = []
        for text in texts:
            try:
                embedding, _ = self._call_qwen_api(text)
                embeddings.append(embedding)
            except Exception as e:
                raise Exception(f"Error generating embeddings: {str(e)}")
        
        return embeddings 
    
    def get_embedding_and_usage(self, text: str) -> Tuple[List[float], Optional[Dict]]:
        """Generate embedding and usage information for a single text."""
        return self._call_qwen_api(text)

    def get_embedding(self, text: str) -> List[float]:
        """Generate embedding for a single text.
        
        Args:
            text: Text to generate embedding for
            
        Returns:
            List of floats representing the embedding vector
        """
        try:
            embedding, _ = self._call_qwen_api(text)
            return embedding
        except Exception as e:
            logger.warning(f"Error getting embedding: {e}")
            return []