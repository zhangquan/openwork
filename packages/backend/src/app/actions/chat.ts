'use server';

import { createStreamableValue } from 'ai/rsc';
import { prisma } from '@/lib/prisma';
import { Message } from '@/types/llm';
import { RPCClient } from '@/lib/grpc-client';
import { getCurrentUser } from './user';
import { getProviderModelByCombinedId, getProviderModelByModelId } from './provider';
import { createSuccessResponse, createErrorResponse, ActionResponse } from '@/lib/response-handler';
import { ChatConfig, AgentType, WebSearch } from '@/types/conversation';
import { getMediaSize } from 'antd/es/grid/style';
// Add RPC response type at the top of the file
interface RPCMessageResponse {
    content: string;
    content_type: string;
    event: string;
    messages: any[] | null;
    metrics: Record<string, any> | null;
    model: string;
    run_id: string;
    agent_id: string;
    session_id: string;
}

class ChatRPCClient {
    private client: RPCClient;

    constructor() {
        this.client = new RPCClient({ port: 5555 });
    }

    async chat(message: string, userId: string, sessionId?: string, modelId?: string, embedder_id?: string) {
        return this.client.call<string>('/chat/chat', [message, userId, sessionId, modelId, embedder_id]);
    }

    async stream(message: string, userId: string, sessionId?: string, modelId?: string, embedder_id?: string, config?: ChatConfig) {
        return this.client.stream<Message>('/chat/stream', [message, userId, sessionId, modelId, embedder_id, config]);
    }

    async getChatHistory(userId: string, sessionId?: string, limit: number = 50) {
        return this.client.call<Array<any>>('/chat/history', [userId, sessionId, limit]);
    }

    async cancelChat(userId: string, sessionId?: string) {
        return this.client.call<{success: boolean, message: string}>('/chat/cancel', [userId, sessionId]);
    }

    async close() {
        this.client.close();
    }
}

const chatClient = new ChatRPCClient();

export async function streamChat(sessionId: string, newMessage: Message, config?: ChatConfig) {

    console.log(newMessage, config);
    const user = await getCurrentUser();

    if(!user.success){
        throw new Error('Application settings not found');
    }
    const setting= user.data.settings;

    try {
        // Get global settings for embedding model
       

        console.log(sessionId);

        const conversation = await prisma.conversation.findUnique({
            where: {
                id: sessionId
            },
            include: {
                messages: {
                    orderBy: {
                        createdAt: 'asc'
                    }
                }
            }
        });
        console.log(conversation);

        if (!conversation) {
            throw new Error('Conversation not found');
        }

        const chatConfig = (conversation as any).chatConfig as ChatConfig | null;
        if (!chatConfig?.modelConfig?.modelId) {
            throw new Error('No model selected for conversation');
        }
      
        let cfg: ChatConfig = config || {
            agent: AgentType.DEFAULT,
            voiceChat: false,
            audioTranscribe: false,
            tools: {
                knowledge: true,
                memory: false,
                webSearch: undefined,
                newspaper: false,
                crawl: undefined
            },
            modelConfig: {
                modelId: chatConfig.modelConfig.modelId,
                num_ctx: 4096,
                temperature: chatConfig.modelConfig.temperature || 0.7,
                top_p: chatConfig.modelConfig.top_p || 1.0,
                top_k: chatConfig.modelConfig.top_k,
                max_tokens: chatConfig.modelConfig.max_tokens,
                presence_penalty: chatConfig.modelConfig.presence_penalty || 0.0,
                frequency_penalty: chatConfig.modelConfig.frequency_penalty || 0.0,
                functionCalling: false,
                responseStructure: false,
                reasoning: false,
                multimodal: false
            }
        }

        const modelResponse = await getProviderModelByCombinedId(chatConfig.modelConfig.modelId);

        if (modelResponse && modelResponse.success) {
            const model = modelResponse.data.model;
            // Stream the chat response
            cfg.modelConfig = {
                modelId: cfg.modelConfig?.modelId || chatConfig.modelConfig.modelId,
                num_ctx: cfg.modelConfig?.num_ctx || 4096,
                temperature: cfg.modelConfig?.temperature,
                top_p: cfg.modelConfig?.top_p,
                top_k: cfg.modelConfig?.top_k,
                max_tokens: cfg.modelConfig?.max_tokens,
                presence_penalty: cfg.modelConfig?.presence_penalty,
                frequency_penalty: cfg.modelConfig?.frequency_penalty,
                functionCalling: cfg.modelConfig?.functionCalling || false,
                responseStructure: cfg.modelConfig?.responseStructure || false,
                reasoning: cfg.modelConfig?.reasoning || false,
                multimodal: cfg.modelConfig?.multimodal || false
            };

            // Make sure to merge the tools configuration from chatConfig
            cfg.tools = {
                ...cfg.tools,
                ...(chatConfig.tools || {}),
                // Ensure crawl tool is properly passed if it exists in the config
                crawl: cfg.tools?.crawl || chatConfig.tools?.crawl
            };
        }
        const streamResponse = await chatClient.stream(
            newMessage.content,
            user.data?.id.toString() || '',
            conversation.id,
            chatConfig.modelConfig.modelId,
            setting.embeddingModelId ?? "alibaba:multimodal-embedding-v1",
            cfg
        );

        return {
            newMessage: streamResponse
        };
    } catch (error) {
        console.error('Stream chat error:', error);
        throw error;
    }
}

export async function getChatHistory(sessionId?: string, limit: number = 50): Promise<ActionResponse<Array<any>>> {
    try {
        const user = await getCurrentUser();
        if (!user.data) {
            return createErrorResponse('User not found');
        }
        const history = await chatClient.getChatHistory(user.data.id.toString(), sessionId, limit);
        return createSuccessResponse(history);
    } catch (error) {
        console.error('Failed to get chat history:', error);
        return createErrorResponse('Failed to get chat history');
    }
}

export async function cancelChat(sessionId: string): Promise<ActionResponse<{success: boolean, message: string}>> {
    try {
        const user = await getCurrentUser();
        if (!user.data) {
            return createErrorResponse('User not found');
        }
        
        const result = await chatClient.cancelChat(user.data.id.toString(), sessionId);
        return createSuccessResponse(result);
    } catch (error) {
        console.error('Failed to cancel chat:', error);
        return createErrorResponse('Failed to cancel chat');
    }
}

