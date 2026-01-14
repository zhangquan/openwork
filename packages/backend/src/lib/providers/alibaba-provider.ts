import OpenAI from 'openai';

import { Message, MessageRole } from '@/types/llm';
import { Provider, ProviderConfig, ChatResponse } from '@/types/provider';

interface AlibabaConfig extends ProviderConfig {
  apiKey: string;
  model: string;
  temperature?: number;
  topP?: number;
  maxTokens?: number;
  baseURL?: string;
}

type ChatRole = MessageRole;

export class AlibabaProvider implements Provider {
  private client: OpenAI;
  private config: AlibabaConfig;

  constructor(config: AlibabaConfig) {
    this.config = config;
    this.client = new OpenAI({
      apiKey: config.apiKey,
      baseURL: config.baseURL || 'https://dashscope.aliyuncs.com/api/v1',
      defaultHeaders: {
        'Authorization': `Bearer ${config.apiKey}`
      }
    });
  }

  async chat(messages: Message[], systemMessage?: string): Promise<ChatResponse> {
    try {
      const response = await this.client.chat.completions.create({
        model: this.config.model,
        messages: [
          ...(systemMessage ? [{ role: 'system' as ChatRole, content: systemMessage }] : []),
          ...messages.map(msg => ({
            role: msg.role as ChatRole,
            content: msg.content
          }))
        ],
        temperature: this.config.temperature,
        top_p: this.config.topP,
        max_tokens: this.config.maxTokens,
      });

      return {
        message: {
          content: response.choices[0].message.content || ''
        }
      };
    } catch (error) {
      console.error('Alibaba chat error:', error);
      throw error;
    }
  }

  async stream(messages: Message[], systemMessage?: string): Promise<AsyncGenerator<ChatResponse, void, unknown>> {
    const generator = async function* (this: AlibabaProvider) {
      try {
        const stream = await this.client.chat.completions.create({
          model: this.config.model,
          messages: [
            ...(systemMessage ? [{ role: 'system' as ChatRole, content: systemMessage }] : []),
            ...messages.map(msg => ({
              role: msg.role as ChatRole,
              content: msg.content
            }))
          ],
          temperature: this.config.temperature,
          top_p: this.config.topP,
          max_tokens: this.config.maxTokens,
          stream: true
        });

        for await (const chunk of stream) {
          const content = chunk.choices[0]?.delta?.content;
          if (content) {
            yield {
              message: {
                content
              }
            };
          }
        }
      } catch (error) {
        console.error('Alibaba stream error:', error);
        throw error;
      }
    }.bind(this);

    return generator();
  }

  async listModels(): Promise<Array<{name: string}>> {
    // For Alibaba, we currently don't have a direct API to list models
    // Return the configured model as the only available option
    return [{ name: this.config.model }];
  }
}

export const alibaba = (modelName: string) => {
  const config = {
    apiKey: process.env.ALIBABA_API_KEY || '',
    model: modelName,
    temperature: 0.7,
    topP: 0.95,
    maxTokens: 2048,
    baseURL: process.env.ALIBABA_API_BASE_URL || 'https://dashscope.aliyuncs.com/api/v1'
  };

  return new AlibabaProvider(config);
}; 