"""Model Configuration

This module defines the supported providers, models, and embedders for the application.
It provides a centralized configuration for all AI model related settings.
"""

# Standard library imports
from dataclasses import dataclass
from enum import Enum
from typing import Dict, List, Optional, Type, Union, Tuple, Any

# Third-party imports
from agno.embedder.base import Embedder
from agno.embedder.openai import OpenAIEmbedder
from agno.embedder.ollama import OllamaEmbedder
from agno.models.base import Model
from agno.models.anthropic import Claude
from agno.models.google import Gemini
from agno.models.groq import Groq
from agno.models.ollama import Ollama
from agno.models.openai import OpenAIChat

# Local application imports
from model.qwen import Qwen
from model.qwen_embedder import QwenEmbedder
from model.qwen_embedder_openai import QwenOpenAIEmbedder
from config.config import Config

config = Config()

class ModelType(Enum):
    """Supported model types."""
    CHAT = "chat"
    COMPLETION = "completion"
    EMBEDDING = "embedding"

@dataclass
class ModelConfig:
    """Model configuration."""
    id: str
    model_class: Type[Model]
    model_type: ModelType
    context_window: int
    input_cost: float
    output_cost: float

@dataclass
class EmbedderConfig:
    """Embedder configuration."""
    id: str
    embedder_class: Type[Embedder]
    dimensions: int
    cost_per_token: float

@dataclass
class ProviderConfig:
    """Provider configuration."""
    models: Dict[str, ModelConfig]
    embedders: Dict[str, EmbedderConfig]
    default_model: str
    default_embedder: str

# Provider configurations
PROVIDER_CONFIGS: Dict[str, ProviderConfig] = {
    "openai": ProviderConfig(
        models={
            "gpt-4": ModelConfig(
                id="gpt-4",
                model_class=OpenAIChat,
                model_type=ModelType.CHAT,
                context_window=8192,
                input_cost=0.03,
                output_cost=0.06,
            ),
            "gpt-4-turbo": ModelConfig(
                id="gpt-4-turbo",
                model_class=OpenAIChat,
                model_type=ModelType.CHAT,
                context_window=128000,
                input_cost=0.01,
                output_cost=0.03,
            ),
            "gpt-3.5-turbo": ModelConfig(
                id="gpt-3.5-turbo",
                model_class=OpenAIChat,
                model_type=ModelType.CHAT,
                context_window=16385,
                input_cost=0.0015,
                output_cost=0.002,
            ),
        },
        embedders={
            "text-embedding-ada-002": EmbedderConfig(
                id="text-embedding-ada-002",
                embedder_class=OpenAIEmbedder,
                dimensions=1536,
                cost_per_token=0.0001,
            ),
        },
        default_model="gpt-4",
        default_embedder="text-embedding-ada-002",
    ),
    "groq": ProviderConfig(
        models={
            "llama-3.3-70b-versatile": ModelConfig(
                id="llama-3.3-70b-versatile",
                model_class=Groq,
                model_type=ModelType.CHAT,
                context_window=8192,
                input_cost=0.0007,
                output_cost=0.0007,
            ),
        },
        embedders={
            "text-embedding-ada-002": EmbedderConfig(
                id="text-embedding-ada-002",
                embedder_class=OpenAIEmbedder,
                dimensions=1536,
                cost_per_token=0.0001,
            ),
        },
        default_model="llama-3.3-70b-versatile",
        default_embedder="text-embedding-ada-002",
    ),
    "anthropic": ProviderConfig(
        models={
            "claude-3-opus": ModelConfig(
                id="claude-3-opus",
                model_class=Claude,
                model_type=ModelType.CHAT,
                context_window=200000,
                input_cost=0.015,
                output_cost=0.075,
            ),
            "claude-3-sonnet": ModelConfig(
                id="claude-3-sonnet",
                model_class=Claude,
                model_type=ModelType.CHAT,
                context_window=200000,
                input_cost=0.003,
                output_cost=0.015,
            ),
        },
        embedders={
            "text-embedding-ada-002": EmbedderConfig(
                id="text-embedding-ada-002",
                embedder_class=OpenAIEmbedder,
                dimensions=1536,
                cost_per_token=0.0001,
            ),
        },
        default_model="claude-3-opus",
        default_embedder="text-embedding-ada-002",
    ),
    "alibaba": ProviderConfig(
        models={
            "qwen-turbo": ModelConfig(
                id="qwen-turbo",
                model_class=Qwen,
                model_type=ModelType.CHAT,
                context_window=8192,
                input_cost=0.002,
                output_cost=0.002,
            ),
            "qwen-plus": ModelConfig(
                id="qwen-plus",
                model_class=Qwen,
                model_type=ModelType.CHAT,
                context_window=32768,
                input_cost=0.004,
                output_cost=0.004,
            ),
            "qwen-max": ModelConfig(
                id="qwen-max",
                model_class=Qwen,
                model_type=ModelType.CHAT,
                context_window=8192,
                input_cost=0.008,
                output_cost=0.008,
            ),
        },
        embedders={
            "multimodal-embedding-v1": EmbedderConfig(
                id="multimodal-embedding-v1",
                embedder_class=QwenEmbedder,
                dimensions=1024,
                cost_per_token=0.0001,
            ),
            "text-embedding-v3": EmbedderConfig(
                id="text-embedding-v3",
                embedder_class=QwenEmbedder,
                dimensions=1024,
                cost_per_token=0.0001,
            ),
        },
        default_model="qwen-max",
        default_embedder="text-embedding-v3",
    ),
    "ollama": ProviderConfig(
        models={
            "deepseek-r1:1.5b": ModelConfig(
                id="deepseek-r1:1.5b",
                model_class=Ollama,  # Using OpenAI-compatible interface
                model_type=ModelType.CHAT,
                context_window=32000,
                input_cost=0.0,  # Local models have no cost
                output_cost=0.0,
            ),
            "deepseek-r1:7b": ModelConfig(
                id="deepseek-r1:7b",
                model_class=Ollama,
                model_type=ModelType.CHAT,
                context_window=32000,
                input_cost=0.0,
                output_cost=0.0,
            ),
            "qwen2.5:1.5b": ModelConfig(
                id="qwen2.5:1.5b",
                model_class=Ollama,
                model_type=ModelType.CHAT,
                context_window=32000,
                input_cost=0.0,
                output_cost=0.0,
            ),
            "qwen2.5:7b": ModelConfig(
                id="qwen2.5:7b",
                model_class=Ollama,
                model_type=ModelType.CHAT,
                context_window=32000,
                input_cost=0.0,
                output_cost=0.0,
            ),
            "mixtral": ModelConfig(
                id="mixtral",
                model_class=Ollama,
                model_type=ModelType.CHAT,
                context_window=32768,
                input_cost=0.0,
                output_cost=0.0,
            ),
            "phi4": ModelConfig(
                id="phi4",
                model_class=Ollama,
                model_type=ModelType.CHAT,
                context_window=32000,
                input_cost=0.0,
                output_cost=0.0,
            ),
        },
        embedders={
            "nomic-embed-text": EmbedderConfig(
                id="nomic-embed-text",
                embedder_class=OllamaEmbedder,
                dimensions=1536,
                cost_per_token=0.0,
            ),
        },
        default_model="deepseek-r1:1.5b",
        default_embedder="nomic-embed-text",
    ),
}

def get_provider_model_class(provider: str, model_name: Optional[str] = None) -> tuple[Type[Model], str]:
    """Get model class and name for a given provider and optional model name.
    
    Args:
        model_id: String in format "provider:model" or just "provider"
        
    Returns:
        Tuple of (model_class, model_name)
        
    Raises:
        ValueError: If provider or model is not supported
    """
  
    
    if provider not in PROVIDER_CONFIGS:
        raise ValueError(f"Unsupported provider: {provider}")
        
    config = PROVIDER_CONFIGS[provider]
    
    if model_name is None:
        model_name = config.default_model
    
    configs = config.models[model_name] if model_name in config.models else config.models[config.default_model]
            
    return configs.model_class

def get_provider_embedder_class(provider: str, embedder_name: Optional[str] = None) -> tuple[Type[Embedder], str]:
    """Get embedder class and name for a given provider.
    
    Args:
        provider: Provider name
        
    Returns:
        Tuple of (embedder_class, embedder_name)
        
    Raises:
        ValueError: If provider is not supported
    """
    if provider not in PROVIDER_CONFIGS:
        raise ValueError(f"Unsupported provider: {provider}")
        
    config = PROVIDER_CONFIGS[provider]
    modelConfig = config.embedders[embedder_name] if embedder_name in config.embedders else config.embedders[config.default_model]
    
    return modelConfig.embedder_class

def get_model_info(model_id: str) -> ModelConfig:
    """Get detailed model information.
    
    Args:
        model_id: String in format "provider:model" or just "provider"
        
    Returns:
        ModelConfig object with model details
        
    Raises:
        ValueError: If provider or model is not supported
    """
    # Split on first colon to get provider, rest is model name
    parts = model_id.split(":", 1)
    if len(parts) != 2:
        raise ValueError(f"Invalid model_id format. Expected 'provider:model', got {model_id}")
    
    provider, model_name = parts

    if provider not in PROVIDER_CONFIGS:
        raise ValueError(f"Unsupported provider: {provider}")
        
    config = PROVIDER_CONFIGS[provider]
    
    if model_name not in config.models:
        raise ValueError(f"Unsupported model {model_name} for provider {provider}")
        
    return config.models[model_name]

def list_supported_providers() -> List[str]:
    """Get list of all supported providers."""
    return list(PROVIDER_CONFIGS.keys())

def list_provider_models(provider: str) -> List[str]:
    """Get list of supported models for a provider."""
    if provider not in PROVIDER_CONFIGS:
        raise ValueError(f"Unsupported provider: {provider}")
    return list(PROVIDER_CONFIGS[provider].models.keys())

def list_provider_embedders(provider: str) -> List[str]:
    """Get list of supported embedders for a provider."""
    if provider not in PROVIDER_CONFIGS:
        raise ValueError(f"Unsupported provider: {provider}")
    return list(PROVIDER_CONFIGS[provider].embedders.keys())

def get_model(model_id: str) -> Model:
    """Get model based on provider.
    
    Args:
        model_id: Model provider and name in format "provider:model" (e.g. "qwen:qwen-max", "ollama:llama2")
        
    Returns:
        Model: Initialized model instance
        
    Raises:
        ValueError: If model_id format is invalid or provider is unsupported
        RuntimeError: If model initialization fails
    """
    # Split on first colon to get provider, rest is model name
    parts = model_id.split(":", 1)
    if len(parts) != 2:
        raise ValueError(f"Invalid model_id format. Expected 'provider:model', got {model_id}")
    
    provider, model_name = parts

    try:
        # Get model class from config
        model_class = get_provider_model_class(provider, model_name)
        # Instantiate model with error handling
        try:
            model = model_class(id=model_name)
            return model
        except Exception as e:
            raise RuntimeError(f"Failed to initialize model {model_name}: {str(e)}")
            
    except Exception as e:
        raise RuntimeError(f"Error initializing model provider ({model_id}): {str(e)}")

def get_embedder(embedder_id: str) -> Embedder:
    """Get embedder based on provider.
    
    Args:
        embedder_id: Embedder provider and name in format "provider:model"
        
    Returns:
        Embedder: Initialized embedder instance
        
    Raises:
        ValueError: If embedder_id format is invalid or provider is unsupported
        RuntimeError: If embedder initialization fails
    """
    # Validate embedder_id
    if not embedder_id or ":" not in embedder_id:
        raise ValueError(f"Invalid embedder_id format. Expected 'provider:model', got {embedder_id}")
        
    # Split on first colon to get provider, rest is embedder name
    parts = embedder_id.split(":", 1)
    if len(parts) != 2:
        raise ValueError(f"Invalid embedder_id format. Expected 'provider:model', got {embedder_id}")
    
    provider, embedder_name = parts

    try:
        embedder_class = get_provider_embedder_class(provider, embedder_name)
        try:
            embedder = embedder_class(id=embedder_name)
            return embedder
        except Exception as e:
            raise RuntimeError(f"Failed to initialize embedder {embedder_id}: {str(e)}")
            
    except Exception as e:
        raise RuntimeError(f"Error initializing embedder provider ({embedder_id}): {str(e)}")

