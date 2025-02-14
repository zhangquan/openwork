export type MessageRole = 'user' | 'assistant' | 'system';

export interface Message {
    role: MessageRole;
    content: string;
    conversationId: number;
    id?: number;
}

export interface DBMessage extends Message {
    id: number;
    createdAt: Date;
    updatedAt: Date;
}

export interface ChatMessage {
    role: MessageRole;
    content: string;
}

export interface ChatResponse {
    message: string | any;
    status: 'success' | 'error';
    error?: string;
}

export interface ProviderConfig {
    model?: string;
    apiEndpoint?: string;
    apiKey?: string;
    temperature?: number;
    topP?: number;
    maxTokens?: number;
}

export interface ChatProvider {
    chat(messages: ChatMessage[], options?: any): Promise<ChatResponse>;
    isAvailable(): Promise<boolean>;
}

export interface ConversationSettings {
    id: number;
    createdAt: Date;
    updatedAt: Date;
    conversationId: number;
    modelId: number;
    temperature: number;
    maxTokens: number | null;
    topP: number;
    topK: number | null;
    presencePenalty: number;
    frequencyPenalty: number;
    systemPrompt: string | null;
    stop: string | null;
    modelName?: string;
    provider?: string;
}

export interface GlobalSettings {
    id: number;
    createdAt: Date;
    updatedAt: Date;
    initialized: boolean;
    userId: number | null;
    vectorDb: string;
    embeddingModelId: number | null;
    embeddingProviderId: number | null;
    embeddingModel?: string;
    transcriptionModel: string;
} 