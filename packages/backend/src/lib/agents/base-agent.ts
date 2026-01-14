import { HumanMessage, SystemMessage, AIMessage } from 'langchain/schema';

export interface RagAgentConfig {
  modelName: string;
  embeddingModel?: string;
  ragMode?: 'naive' | 'graph';
  topK?: number;
}

export interface ChatResponse {
  content: string;
  thinking?: string;
  rag?: string;
}

export interface RagAgent {
  chat(userMessage: string): Promise<ChatResponse>;
  clearHistory(): void;
  setRagMode(mode: 'naive' | 'graph'): void;
}

// 基础消息类型
export type Message = HumanMessage | SystemMessage | AIMessage;

// 基础状态接口
export interface BaseAgentState {
  messages: Message[];
  userInput: string;
  needsRag: boolean;
  ragResult?: string;
  thinking?: string;
  finalResponse?: string;
} 