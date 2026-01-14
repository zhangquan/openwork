import { CloudOutlined, DesktopOutlined, ThunderboltOutlined } from '@ant-design/icons';
import { LLMProviderEnum } from '@/config/llm-config';
import { ProviderSetting } from '@prisma/client';

export function getProviderIcon(provider: LLMProviderEnum) {
  switch (provider) {
    case LLMProviderEnum.OPENAI:
      return ThunderboltOutlined;
    case LLMProviderEnum.OLLAMA:
      return DesktopOutlined;
    case LLMProviderEnum.ANTHROPIC:
      return CloudOutlined;
    default:
      return CloudOutlined;
  }
}

export function getProviderName(provider: LLMProviderEnum) {
  switch (provider) {
    case LLMProviderEnum.OPENAI:
      return 'OpenAI';
    case LLMProviderEnum.OLLAMA:
      return 'Ollama';
    case LLMProviderEnum.ANTHROPIC:
      return 'Anthropic';
    default:
      return provider;
  }
}

export function getProviderDescription(provider: LLMProviderEnum) {
  switch (provider) {
    case LLMProviderEnum.OPENAI:
      return 'Leading AI provider with GPT models, offering powerful language capabilities and embeddings.';
    case LLMProviderEnum.OLLAMA:
      return 'Run large language models locally with Ollama. Supports various open-source models.';
    case LLMProviderEnum.ANTHROPIC:
      return 'Advanced AI models with Claude, known for safety and reliability in complex tasks.';
    default:
      return 'Custom AI provider integration';
  }
}

export function isLocalProvider(provider: ProviderSetting | string): boolean {
  if (typeof provider === 'string') {
    return provider === LLMProviderEnum.OLLAMA;
  }
  return provider.isLocal;
} 
