from typing import List, Callable, Optional
import aiohttp

class EmbeddingFunc:
    def __init__(
        self,
        embedding_dim: int,
        max_token_size: int,
        func: Callable[[List[str]], List[List[float]]]
    ):
        self.embedding_dim = embedding_dim
        self.max_token_size = max_token_size
        self.func = func
        
    async def __call__(self, texts: List[str]) -> List[List[float]]:
        return await self.func(texts)

async def ollama_embed(texts: List[str], embed_model: str, host: str = "http://localhost:11434") -> List[List[float]]:
    async with aiohttp.ClientSession() as session:
        embeddings = []
        for text in texts:
            async with session.post(
                f"{host}/api/embeddings",
                json={"model": embed_model, "prompt": text}
            ) as response:
                result = await response.json()
                embeddings.append(result['embedding'])
        return embeddings 