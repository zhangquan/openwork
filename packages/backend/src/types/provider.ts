import { Message } from './llm';
import { ProviderSetting, ProviderModel } from '@prisma/client';
export interface ProviderConfig {
  model: string;
  temperature?: number;
  topP?: number;
  maxTokens?: number;
}

export interface ChatResponse {
  message: {
    content: string;
  };
}

export interface Provider {
  /**
   * Send a chat completion request
   * @param messages The messages to send
   * @param systemMessage Optional system message
   * @returns A promise that resolves to the chat response
   */
  chat(messages: Message[], systemMessage?: string): Promise<ChatResponse>;

  /**
   * Send a streaming chat completion request
   * @param messages The messages to send
   * @param systemMessage Optional system message
   * @returns A promise that resolves to a streaming response
   */
  stream(messages: Message[], systemMessage?: string): Promise<AsyncGenerator<ChatResponse, void, unknown>>;

  /**
   * List available models for this provider
   * @returns A promise that resolves to an array of model information
   */
  listModels(): Promise<Array<{name: string}>>;
} 


export type ProviderWithModels = ProviderSetting & { models: ProviderModel[] };