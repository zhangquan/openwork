"""
LLM Factory - 统一的 LLM 初始化工厂

支持的提供商:
- OpenAI (包括 OpenRouter, Ollama 等兼容 API)
- Anthropic
- Google Generative AI
- Aliyun (阿里云通义)
"""

from typing import Dict, Any, Optional
from langchain_openai import ChatOpenAI
from langchain_anthropic import ChatAnthropic
from langchain_google_genai import ChatGoogleGenerativeAI


def create_llm(
    config: Dict[str, Any],
    model_key: str = "deep_think_llm",
    streaming: bool = True
):
    """
    根据配置创建 LLM 实例
    
    Args:
        config: 配置字典，包含:
            - llm_provider: LLM 提供商 (openai/anthropic/google/aliyun/ollama/openrouter)
            - backend_url: API 端点 URL (可选)
            - model_kwargs: 模型额外参数，如 parallel_tool_calls, tool_choice 等
            - api_keys: API 密钥字典 (可选)
            - deep_think_llm: 深度思考模型名称
            - quick_think_llm: 快速思考模型名称
        model_key: 配置中的模型名称键 (默认 "deep_think_llm")
        streaming: 是否启用流式输出 (默认 True)
        
    Returns:
        配置好的 LLM 实例
        
    Raises:
        ValueError: 不支持的 LLM 提供商
    """
    llm_provider = config.get("llm_provider", "openai").lower()
    backend_url = config.get("backend_url")
    model_name = config.get(model_key, "gpt-4o")
    
    # 获取模型额外参数
    model_kwargs = _get_model_kwargs(config)
    
    if llm_provider in ["openai", "ollama", "openrouter"]:
        return ChatOpenAI(
            model=model_name,
            base_url=backend_url,
            model_kwargs=model_kwargs,
            streaming=streaming
        )
    
    if llm_provider == "aliyun":
        aliyun_api_key = config.get("api_keys", {}).get("aliyun")
        return ChatOpenAI(
            model=model_name,
            base_url=backend_url,
            api_key=aliyun_api_key,
            model_kwargs=model_kwargs,
            streaming=streaming
        )
    
    if llm_provider == "anthropic":
        return ChatAnthropic(
            model=model_name,
            base_url=backend_url,
            model_kwargs=model_kwargs,
            streaming=streaming
        )
    
    if llm_provider == "google":
        return ChatGoogleGenerativeAI(
            model=model_name,
            model_kwargs=model_kwargs,
            streaming=streaming
        )
    
    raise ValueError(f"Unsupported LLM provider: {llm_provider}")


def _get_model_kwargs(config: Dict[str, Any]) -> Dict[str, Any]:
    """
    从配置中提取模型额外参数
    
    注意: LangChain 1.2+ 要求 temperature 作为显式参数传递，
    不应放在 model_kwargs 中。此函数会自动移除 temperature 参数。
    """
    model_kwargs = config.get("model_kwargs", {}).copy()
    
    # LangChain 1.2+ 要求 temperature 作为显式参数传递
    # 从 model_kwargs 中移除 temperature，避免警告
    model_kwargs.pop("temperature", None)
    
    return model_kwargs

