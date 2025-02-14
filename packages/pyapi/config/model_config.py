"""Model Configuration

This module defines the supported providers, models, and embedders for the application.
It provides a centralized configuration for all AI model related settings.
"""

from dataclasses import dataclass
from enum import Enum
from typing import Dict, List, Optional, Type, Union, Tuple

from agno.embedder.base import Embedder
from agno.embedder.openai import OpenAIEmbedder
from agno.models.base import Model
from agno.models.anthropic import Claude
from agno.models.google import Gemini
from agno.models.openai import OpenAIChat
from agno.models.ollama import Ollama
from agno.embedder.ollama import OllamaEmbedder
from agno.models.groq import Groq
from model.qwen import Qwen
from model.qwen_embedder import QwenEmbedder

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
    "qwen": ProviderConfig(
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
                dimensions=1536,
                cost_per_token=0.0001,
            ),
        },
        default_model="qwen-turbo",
        default_embedder="multimodal-embedding-v1",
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

def get_provider_model(model_id: str) -> tuple[Type[Model], str]:
    """Get model class and name for a given provider:model string.
    
    Args:
        model_id: String in format "provider:model" or just "provider"
        
    Returns:
        Tuple of (model_class, model_name)
        
    Raises:
        ValueError: If provider or model is not supported
    """
    parts = model_id.split(":")
    provider = parts[0]
    
    if provider not in PROVIDER_CONFIGS:
        raise ValueError(f"Unsupported provider: {provider}")
        
    config = PROVIDER_CONFIGS[provider]
    
    if len(parts) == 1:
        model_name = config.default_model
    else:
        model_name = parts[1]
        if model_name not in config.models:
            raise ValueError(f"Unsupported model {model_name} for provider {provider}")
            
    return config.models[model_name].model_class, model_name

def get_provider_embedder(provider: str) -> tuple[Type[Embedder], str]:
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
    embedder_name = config.default_embedder
    
    return config.embedders[embedder_name].embedder_class, embedder_name

def get_model_info(model_id: str) -> ModelConfig:
    """Get detailed model information.
    
    Args:
        model_id: String in format "provider:model" or just "provider"
        
    Returns:
        ModelConfig object with model details
        
    Raises:
        ValueError: If provider or model is not supported
    """
    parts = model_id.split(":")
    provider = parts[0]
    
    if provider not in PROVIDER_CONFIGS:
        raise ValueError(f"Unsupported provider: {provider}")
        
    config = PROVIDER_CONFIGS[provider]
    model_name = parts[1] if len(parts) > 1 else config.default_model
    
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

def get_model_and_embedder(model_id: str, embedder_id: Optional[str] = None) -> Tuple[Model, Optional[Embedder]]:
    """Get model and embedder based on provider.
    
    Args:
        model_id: Model provider and name in format "provider:model" (e.g. "qwen:qwen-max", "ollama:llama2")
        embedder_id: Optional embedder provider and name. If not provided, no embedder will be initialized
        
    Returns:
        Tuple[Model, Optional[Embedder]]: Initialized model and optional embedder instances.
        If embedder_id is not provided, embedder will be None.
        
    Raises:
        ValueError: If model_id or embedder_id format is invalid or provider is unsupported
        RuntimeError: If model or embedder initialization fails
    """
    # Validate model_id
    if not model_id or ":" not in model_id:
        raise ValueError(f"Invalid model_id format. Expected 'provider:model', got {model_id}")
    
    # Validate embedder_id if provided
    if embedder_id and ":" not in embedder_id:
        raise ValueError(f"Invalid embedder_id format. Expected 'provider:model', got {embedder_id}")
        
    model_provider = model_id.split(":")[0].lower()

    try:
        # Get model class from config
        model_class, model_name = get_provider_model(model_id)
        # Instantiate model with error handling
        try:
            model = model_class(id=model_name)
        except Exception as e:
            raise RuntimeError(f"Failed to initialize model {model_name}: {str(e)}")
            
        # Handle embedder initialization only if embedder_id is provided
        embedder = None
        if embedder_id:
            embedder_provider = embedder_id.split(":")[0].lower()
            try:
                embedder_class, embedder_name = get_provider_embedder(embedder_provider)
                provider_config = PROVIDER_CONFIGS[embedder_provider]
                embedder_config = provider_config.embedders[embedder_name]
                embedder = embedder_class(id=embedder_name, dimensions=embedder_config.dimensions)
            except Exception as e:
                raise RuntimeError(f"Failed to initialize embedder {embedder_id}: {str(e)}")
            
        return model, embedder
        
    except Exception as e:
        provider_info = f"model={model_provider}"
        if embedder_id:
            provider_info += f", embedder={embedder_id.split(':')[0].lower()}"
        raise RuntimeError(f"Error initializing providers ({provider_info}): {str(e)}") 