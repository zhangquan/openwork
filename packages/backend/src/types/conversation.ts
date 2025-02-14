export enum MessageStatus {
  Memory = 'memory',
  Thinking = 'thinking',
  Streaming = 'streaming',
  Completed = 'completed',
  Rag = 'rag'
}

export interface IConversationSettings {
  id: number;
  modelId: number;
  conversationId: number;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IConversation {
  id: number;
  name: string | null;
  messages?: IMessage[];
  createdAt?: Date;
  updatedAt?: Date;
  settings?: IConversationSettings | null;
}

export interface IMessage {
  id: number;
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface IMessageWithStatus extends IMessage {
  thinking?: string;
  thinkingOpen?: boolean;
  rag?: string;
  ragOpen?: boolean;
  status?: MessageStatus;
} 

