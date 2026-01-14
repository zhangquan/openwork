export interface Message {
  id?: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt?: Date;
  status?: MessageStatus;
}

export enum MessageStatus {
  Pending = 'pending',
  Completed = 'completed',
  Failed = 'failed'
}

export interface ChatConfig {
  modelConfig: {
    modelId: string;
    num_ctx?: number;
    temperature?: number;
    top_p?: number;
    presence_penalty?: number;
    frequency_penalty?: number;
  };
}

export interface Conversation {
  id: string;
  name: string;
  chatConfig: ChatConfig;
  messages: Message[];
  createdAt: string;
  updatedAt: string;
} 