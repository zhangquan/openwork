export type MessageRole = 'user' | 'assistant' | 'system';

export interface Message {
    role: MessageRole;
    content?: any;
    contentType?: string;
    event?: string;
    messages?: Message[];
    metrics?: Record<string, any>;
    model?: string;
    runId?: string;
    agentId?: string;
    sessionId?: string;
    workflowId?: string;
    tools?: Record<string, any>[];
    createdAt: number;
    id?: number;
}

export interface DBMessage extends Message {
    id: number;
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

export interface GlobalSettings {
    id: string;
    createdAt: Date;
    updatedAt: Date;
    initialized: boolean;
    userId: string | null;
    vectorDb: string;
    embeddingModelId: string | null;
    llmModelId: string | null;
    chunkSize: number;
    overlap: number;
    radius: number;
    ragType: string;
    speechModelId: string | null;
    transcriptionModelId: string | null;
} 