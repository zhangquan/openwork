'use server';

import { streamText } from 'ai';
import { createStreamableValue } from 'ai/rsc';
import { prisma } from '@/lib/prisma';
import { ollama } from '@/lib/providers/ollama-provider';
import { alibaba } from '@/lib/providers/alibaba-provider';
import { lightragClient } from '../../lib/rpc-api/lightrag';
import { generateRagSystemMessage, defaultSystemMessage } from '@/lib/templates';
import { Message, DBMessage, MessageRole, GlobalSettings } from '@/types/llm';
import { ChatConfig } from '@/types/conversation';
import { processStream } from '@/lib/stream-utils';
import { StreamingTextResponse } from '@/lib/streaming-text-response';

export async function streamChat(newMessage: any, rag: boolean = false) {
    'use server';
    const stream = new StreamingTextResponse();

    try {
        // Get global settings for embedding model
        const settings = await prisma.settings.findFirst() as GlobalSettings | null;
        if (!settings) {
            throw new Error('Application settings not found');
        }

        const conversation = await prisma.conversation.findUnique({
            where: {
                id: newMessage.conversationId
            }
        });

        if (!conversation) {
            stream.error(new Error('Conversation not found'));
            return { newMessage: stream.value };
        }

        const chatConfig = (conversation as any).chatConfig as ChatConfig | null;
        const modelId = chatConfig?.modelConfig?.modelId || 'ollama:deepseek-r1:7b';
        const [provider, modelName] = modelId.split(':');

        // Get conversation history
        const history = await prisma.message.findMany({
            where: {
                conversationId: newMessage.conversationId,
                id: newMessage.id ? { not: newMessage.id } : undefined
            },
            orderBy: {
                createdAt: 'asc'
            }
        }) as DBMessage[];

        let ragResult = '';
        let systemMessage = defaultSystemMessage;

        if (rag) {
            try {
                // Use embedding model from settings
                const ragResponse = await lightragClient.ragQuery(
                    newMessage.content,
                    modelName,
                    "naive",
                    settings.embeddingModel || "nomic-embed-text",
                    3
                );
                
                // Convert AsyncGenerator to string
                for await (const chunk of ragResponse) {
                    ragResult += chunk;
                }

                // Get appropriate system message based on RAG result
                if (ragResult) {
                    systemMessage = generateRagSystemMessage(ragResult);
                }
            } catch (error) {
                console.error('RAG query failed:', error);
                // Continue with default system message
            }
        }

        // Convert history to the format expected by the provider
        const messages = history.map(msg => ({
            role: msg.role as MessageRole,
            content: msg.content,
            conversationId: msg.conversationId
        }));

        // Add the new message
        messages.push(newMessage);

        (async () => {
            try {
                // Add RAG result at the beginning of the response only if it succeeded
                if (ragResult) {
                    stream.update(`<rag>${ragResult}</rag>`);
                }

                let client;
                if (provider === 'alibaba') {
                    client = alibaba(modelName);
                } else if (provider === 'ollama') {
                    client = ollama(modelName, {
                        temperature: chatConfig?.modelConfig?.temperature || 0.7,
                        topP: chatConfig?.modelConfig?.top_p || 1.0
                    });
                } else {
                    throw new Error(`Unsupported provider: ${provider}`);
                }

                const streamResponse = await client.stream(messages, systemMessage);
                for await (const chunk of streamResponse) {
                    stream.update(chunk.message.content);
                }
                
                stream.done();
            } catch (error) {
                console.error('Error processing stream:', error);
                stream.error(error as Error);
            }
        })();

        return {
            newMessage: stream.value,
        };
    } catch (error) {
        console.error('Stream chat error:', error);
        stream.error(error as Error);
        return {
            newMessage: stream.value,
        };
    }
}

