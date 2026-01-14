import { BaseModel, ID } from './common';

export enum MessageStatus {
  Memory = 'memory',
  Thinking = 'thinking',
  Streaming = 'streaming',
  Completed = 'completed',
  Rag = 'rag',
  Done = 'done',
  Error = 'error'
}

export interface IConversationSettings extends BaseModel {
  modelId: string;
  conversationId: ID;
  temperature: number;
  maxTokens?: number;
  topP: number;
  topK?: number;
  presencePenalty: number;
  frequencyPenalty: number;
  systemPrompt?: string;
  stop?: string;
}

export interface IConversation extends BaseModel {
  name: string | null;
  messages?: IMessage[];
  chatConfig?: ChatConfig | null;
  userId: string;
}

export interface IMessageRag {
  content: string;
}

export interface IMessageThinking {
  content: string;
}

export interface IMessage {
  id: ID;
  role: 'user' | 'assistant' | 'system';
  content: string;
  conversationId: ID;
  createdAt: Date;
  updatedAt: Date;
  rag?: IMessageRag;
  thinking?: IMessageThinking;
  thinkingOpen?: boolean;
  ragOpen?: boolean;
}

export interface IMessageWithStatus extends IMessage {
  status?: MessageStatus;
}

export enum AgentType {
  CHAT = 'chat',
  RAG = 'rag',
  AGENT = 'agent'
}

export enum WebSearch {
  GOOGLE_SEARCH = 'google',
  BAIDU_SEARCH = 'baidu',
  DUCKDUCKGO = 'duckduckgo',

}

export enum Crawl {
  CRAWL4AI = 'crawl4Ai',
  FIRECRAWL = 'firecrawl'
}

export interface ChatConfig {
  agent?: AgentType;
  voiceChat?: boolean;
  audioTranscribe?: boolean;
  tools?: {
    knowledge?: boolean;
    memory?: boolean;
    webSearch?: WebSearch;
    newspaper?: boolean;
    crawl?: Crawl;
    enhancedSearch?: boolean;
  },
  modelConfig?: {
    modelId: string;
    num_ctx: number;
    temperature?: number;
    top_p?: number;
    top_k?: number;
    max_tokens?: number;
    presence_penalty?: number;
    frequency_penalty?: number;
    functionCalling?: boolean;
    responseStructure?: boolean;
    reasoning?: boolean;
    multimodal?: boolean;
    embeddingModelId?:string
  }
}