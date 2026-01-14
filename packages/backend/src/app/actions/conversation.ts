'use server';

import { prisma } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import { getDefaultProviderAndModel } from './provider';
import { createSuccessResponse, createErrorResponse, ActionResponse } from '@/lib/response-handler';
import { DEFAULT_CONVERSATION_TITLE } from '@/lib/constants';
import { ID } from '@/types/common';
import { ChatConfig } from '@/types/conversation';

export interface Conversation {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export async function getConversations(): Promise<ActionResponse<Conversation[]>> {
  try {
    const conversations = await prisma.conversation.findMany({
      orderBy: {
        updatedAt: 'desc',
      },
    });

    const formattedConversations: Conversation[] = conversations.map(conv => ({
      ...conv,
      name: conv.name || '',
      createdAt: conv.createdAt.toISOString(),
      updatedAt: conv.updatedAt.toISOString(),
    }));

    return createSuccessResponse(formattedConversations);
  } catch (error) {
    return createErrorResponse('获取会话列表失败');
  }
}

export async function createConversation(modelId?: string) {
  try {

    if (!modelId) {
      const defaultResponse = await getDefaultProviderAndModel();
      if (!defaultResponse.success) {
        throw new Error(defaultResponse.error || 'Failed to get default provider and model');
      }

      const { provider, model } = defaultResponse.data;
      modelId = `${provider.provider}:${model.name}`;
    }

    const chatConfig: ChatConfig = {
      modelConfig: {
        modelId: modelId,
        num_ctx: 4096,
        temperature: 0.7,
        top_p: 1.0,
        presence_penalty: 0.0,
        frequency_penalty: 0.0
      }
    };

    const conversation = await prisma.conversation.create({
      data: {
        name: DEFAULT_CONVERSATION_TITLE,
        chatConfig: chatConfig as any
      }
    });

    revalidatePath('/chat');
    return createSuccessResponse(conversation);
  } catch (error) {
    console.error('Failed to create conversation:', error);
    return createErrorResponse(error instanceof Error ? error : 'Failed to create conversation');
  }
}

export async function updateConversation(id: string, name: string) {
  try {
    const conversation = await prisma.conversation.update({
      where: { id },
      data: { name },
    });

    revalidatePath('/chat', 'layout');
    return createSuccessResponse({
      ...conversation,
      createdAt: conversation.createdAt.toISOString(),
      updatedAt: conversation.updatedAt.toISOString(),
    });
  } catch (error) {
    return createErrorResponse('更新会话失败');
  }
}

export async function deleteConversation(id: string) {
  try {
    await prisma.message.deleteMany({
      where: { conversationId: id },
    });

    await prisma.conversation.delete({
      where: { id },
    });

    revalidatePath('/chat', 'layout');
    return createSuccessResponse(true);
  } catch (error) {
    return createErrorResponse('删除会话失败');
  }
}

export async function findOrCreateEmptyConversation() {
  try {
    const emptyConversation = await prisma.conversation.findFirst({
      where: {
        messages: {
          none: {}
        }
      },
      orderBy: {
        updatedAt: 'desc'
      }
    });

    if (emptyConversation) {
      return createSuccessResponse({
        ...emptyConversation,
        createdAt: emptyConversation.createdAt.toISOString(),
        updatedAt: emptyConversation.updatedAt.toISOString(),
      });
    }

    // Get default provider and model
    const defaultResponse = await getDefaultProviderAndModel();
    if (!defaultResponse.success) {
      throw new Error(defaultResponse.error || 'Failed to get default provider and model');
    }

    const { provider, model } = defaultResponse.data;
    const modelId = `${provider.provider}:${model.name}`;

    const chatConfig: ChatConfig = {
      modelConfig: {
        modelId: modelId,
        num_ctx: 4096,
        temperature: 0.7,
        top_p: 1.0,
        presence_penalty: 0.0,
        frequency_penalty: 0.0
      }
    };

    const newConversation = await prisma.conversation.create({
      data: {
        name: 'New Chat',
        chatConfig: chatConfig as any
      }
    });

    revalidatePath('/chat', 'layout');
    return createSuccessResponse({
      ...newConversation,
      createdAt: newConversation.createdAt.toISOString(),
      updatedAt: newConversation.updatedAt.toISOString(),
    });
  } catch (error) {
    return createErrorResponse('Failed to create new conversation');
  }
}

export async function createConversationWithMessage(content: string, provideModelId?: string) {
  if (!provideModelId) {
    const defaultResponse = await getDefaultProviderAndModel();
    if (!defaultResponse.success) {
      return createErrorResponse(defaultResponse.error || 'Failed to get default provider and model');
    }
    const { provider, model } = defaultResponse.data;
    provideModelId = `${provider.provider}:${model.name}`;
  }
  try {
    const chatConfig: ChatConfig = {
      modelConfig: {
        modelId: provideModelId,
        num_ctx: 4096,
        temperature: 0.7,
        top_p: 1.0,
        presence_penalty: 0.0,
        frequency_penalty: 0.0
      }
    };

    const conversation = await prisma.conversation.create({
      data: {
        name: content.slice(0, 50),
        chatConfig: chatConfig as any,
        messages: {
          create: {
            role: 'user',
            content
          }
        }
      },
      include: {
        messages: true
      }
    });

    revalidatePath('/chat', 'layout');
    return createSuccessResponse({
      ...conversation,
      createdAt: conversation.createdAt.toISOString(),
      updatedAt: conversation.updatedAt.toISOString(),
    });
  } catch (error) {
    console.error('Error creating conversation:', error);
    return createErrorResponse('Failed to create conversation');
  }
}

export async function getConversation(id: string) {
  try {
    const conversation = await prisma.conversation.findUnique({
      where: { id },
      include: {
        messages: true
      }
    });

    if (!conversation) {
      return createErrorResponse('Conversation not found');
    }

    return createSuccessResponse(conversation);
  } catch (error) {
    console.error('Failed to get conversation:', error);
    return createErrorResponse(error instanceof Error ? error : 'Failed to get conversation');
  }
}

export async function setModelForConversation(
  conversationId: string,
  provideModelId: string
) {
  try {
    const conversation = await prisma.conversation.findUnique({
      where: { id: conversationId }
    });

    if (!conversation) {
      return createErrorResponse('Conversation not found');
    }

    // Create a default chatConfig or use existing one
    const existingConfig = conversation.chatConfig as unknown as ChatConfig | null;
    const chatConfig: ChatConfig = {
      ...(existingConfig || {}),
      modelConfig: {
        ...(existingConfig?.modelConfig || {}),
        modelId: provideModelId,
        num_ctx: 4096,
        temperature: 0.7,
        top_p: 1.0,
        presence_penalty: 0.0,
        frequency_penalty: 0.0
      }
    };

    await prisma.conversation.update({
      where: { id: conversationId },
      data: {
        chatConfig: chatConfig as any
      }
    });

    revalidatePath('/chat', 'layout');
    return createSuccessResponse(true);
  } catch (error) {
    console.error('Failed to set model for conversation:', error);
    return createErrorResponse(error instanceof Error ? error : 'Failed to set model for conversation');
  }
}

export async function saveChatConfig(
  conversationId: string,
  config: ChatConfig
) {
  console.log(config);
  try {
    const conversation = await prisma.conversation.findUnique({
      where: { id: conversationId }
    });

    if (!conversation) {
      return createErrorResponse('Conversation not found');
    }

    // Merge with existing config if any
    const existingConfig = conversation.chatConfig as unknown as ChatConfig | null;
    const mergedConfig: ChatConfig = {
      ...(existingConfig || {}),
      ...config,
      modelConfig: {
        ...(existingConfig?.modelConfig || {}),
        ...(config.modelConfig || {}),
        modelId: config.modelConfig?.modelId || existingConfig?.modelConfig?.modelId || '',
        num_ctx: config.modelConfig?.num_ctx || existingConfig?.modelConfig?.num_ctx || 4096
      },
      tools: {
        ...(existingConfig?.tools || {}),
        ...(config.tools || {})
      }
    };

    await prisma.conversation.update({
      where: { id: conversationId },
      data: {
        chatConfig: mergedConfig as any
      }
    });

    revalidatePath('/chat', 'layout');
    return createSuccessResponse(true);
  } catch (error) {
    console.error('Failed to save chat config:', error);
    return createErrorResponse(error instanceof Error ? error : 'Failed to save chat config');
  }
}
