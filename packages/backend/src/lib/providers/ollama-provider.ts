import { Message, MessageRole } from '@/types/llm';
import { Provider, ProviderConfig, ChatResponse } from '@/types/provider';
import { OllamaRPCClient, OllamaRPCOptions, OllamaResponse } from '../rpc-api/ollama-rpc-client';

interface OllamaConfig extends ProviderConfig {
  host?: string;
  port?: number;
}

type ChatRole = MessageRole;

export class OllamaProvider implements Provider {
  private client: OllamaRPCClient;
  private config: OllamaConfig;

  constructor(config: OllamaConfig) {
    this.config = config;
    const rpcOptions: OllamaRPCOptions = {
      host: config.host,
      port: config.port
    };
    this.client = new OllamaRPCClient(rpcOptions);
  }

  async chat(messages: Message[], systemMessage?: string): Promise<ChatResponse> {
    try {
      const response = await this.client.chat({
        messages: [
          ...(systemMessage ? [{ role: 'system' as ChatRole, content: systemMessage }] : []),
          ...messages.map(msg => ({
            role: msg.role as ChatRole,
            content: msg.content
          }))
        ],
        model: this.config.model,
        temperature: this.config.temperature,
        top_p: this.config.topP,
        stream: false
      });

      if ('error' in response && response.error) {
        throw new Error(response.error);
      }

      return {
        message: {
          content: 'message' in response ? response.message : ''
        }
      };
    } catch (error) {
      console.error('Ollama chat error:', error);
      throw error;
    }
  }

  async stream(messages: Message[], systemMessage?: string): Promise<AsyncGenerator<ChatResponse, void, unknown>> {
    const generator = async function* (this: OllamaProvider) {
      try {
        const response = await this.client.stream({
          messages: [
            ...(systemMessage ? [{ role: 'system' as ChatRole, content: systemMessage }] : []),
            ...messages.map(msg => ({
              role: msg.role as ChatRole,
              content: msg.content
            }))
          ],
          model: this.config.model,
          temperature: this.config.temperature,
          top_p: this.config.topP
        });

        for await (const chunk of response) {
          if (chunk.error) {
            throw new Error(chunk.error);
          }
          if (chunk.message) {
            yield {
              message: {
                content: chunk.message
              }
            };
          }
        }
      } catch (error) {
        console.error('Ollama stream error:', error);
        throw error;
      }
    }.bind(this);

    return generator();
  }

  async listModels() {
    try {
      const response = await this.client.listModels();
      if (response.error) {
        throw new Error(response.error);
      }
      return response.models || [];
    } catch (error) {
      console.error('Ollama list models error:', error);
      throw error;
    }
  }
}

export const ollama = (modelName: string, options: Partial<OllamaConfig> = {}) => {
  const config = {
    model: modelName,
    temperature: 0.7,
    topP: 0.95,
    ...options
  };

  return new OllamaProvider(config);
}; 