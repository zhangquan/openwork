'use server';

import { prisma } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import { loadSettings } from './settings';
import { getDefaultProviderAndModel } from './provider';
import { createSuccessResponse, createErrorResponse, ActionResponse } from '@/lib/error-handler';

export interface Conversation {
  id: number;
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

export async function createConversation() {
  try {
    const defaultResponse = await getDefaultProviderAndModel();
    if (!defaultResponse.success) {
      throw new Error(defaultResponse.error || 'Failed to get default provider and model');
    }

    const { provider, model } = defaultResponse.data;

    const conversation = await prisma.conversation.create({
      data: {
        settings: {
          create: {
            modelId: model.id,
          }
        }
      }
    });

    return createSuccessResponse(conversation);
  } catch (error) {
    console.error('Failed to create conversation:', error);
    return createErrorResponse(error instanceof Error ? error : 'Failed to create conversation');
  }
}

export async function updateConversation(id: number, name: string) {
  try {
    const conversation = await prisma.conversation.update({
      where: { id },
      data: { name },
    });
    revalidatePath('/chat');
    return createSuccessResponse({
      ...conversation,
      createdAt: conversation.createdAt.toISOString(),
      updatedAt: conversation.updatedAt.toISOString(),
    });
  } catch (error) {
    return createErrorResponse('更新会话失败');
  }
}

export async function deleteConversation(id: number) {
  try {
    await prisma.message.deleteMany({
      where: { conversationId: id },
    });

    await prisma.conversation.delete({
      where: { id },
    });
    
    revalidatePath('/chat');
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

    const { model } = defaultResponse.data;

    const newConversation = await prisma.conversation.create({
      data: { 
        name: 'New Chat',
        settings: {
          create: {
            modelId: model.id
          }
        }
      }
    });

    revalidatePath('/chat');
    return createSuccessResponse({
      ...newConversation,
      createdAt: newConversation.createdAt.toISOString(),
      updatedAt: newConversation.updatedAt.toISOString(),
    });
  } catch (error) {
    return createErrorResponse('Failed to create new conversation');
  }
}

export async function createConversationWithMessage(content: string, modelId?: number) {
  if (!modelId) {
    const defaultResponse = await getDefaultProviderAndModel();
    if (!defaultResponse.success) {
      return createErrorResponse(defaultResponse.error || 'Failed to get default provider and model');
    }
    modelId = defaultResponse.data.model.id;
  }
  try {
    const conversation = await prisma.conversation.create({
      data: {
        name: content.slice(0, 50),
        settings: {
          create: {
            modelId
          }
        },
        messages: {
          create: {
            role: 'user',
            content
          }
        }
      },
      include: {
        settings: true,
        messages: true
      }
    });

    revalidatePath('/chat');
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

export async function getConversation(id: number) {
  try {
    const conversation = await prisma.conversation.findUnique({
      where: { id },
      include: {
        messages: true,
        settings: true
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

export async function getConversationModalConfig(id: number) {
  try {
    const conversation = await prisma.conversation.findUnique({
      where: { id },
      include: {
        settings: true
      }
    });

    if (!conversation) {
      return createErrorResponse('Conversation not found');
    }
    

    return createSuccessResponse(conversation.settings);
  } catch (error) {
    console.error('Failed to get conversation modal config:', error);
    return createErrorResponse(error instanceof Error ? error : 'Failed to get conversation modal config');
  }
}

export async function setModelForConversation(
  conversationId: number, 
  modelId: number
) {
  try {
    await prisma.conversationSettings.upsert({
      where: { conversationId },
      create: { 
        conversationId,
        modelId
      },
      update: { 
        modelId
      }
    });
    
    revalidatePath(`/chat/${conversationId}`);
    return createSuccessResponse(true);
  } catch (error) {
    console.error('Error setting model:', error);
    return createErrorResponse('Failed to set model for conversation');
  }
}

export async function getConversationSettings(conversationId: number) {
  try {
    const settings = await prisma.conversationSettings.findUnique({
      where: { conversationId }
    });
    
    if (!settings) {
      // Get default provider and model if no settings found
      const defaultResponse = await getDefaultProviderAndModel();
      if (!defaultResponse.success) {
        throw new Error(defaultResponse.error || 'Failed to get default provider and model');
      }

      return createSuccessResponse({
        model: defaultResponse.data.model,
        provider: defaultResponse.data.provider
      });
    }

    // Get model and provider information
    const model = await prisma.providerModel.findUnique({
      where: { id: settings.modelId },
      include: {
        providerSetting: true
      }
    });

    if (!model) {
      // If model not found, return default settings
      const defaultResponse = await getDefaultProviderAndModel();
      if (!defaultResponse.success) {
        throw new Error(defaultResponse.error || 'Failed to get default provider and model');
      }

      return createSuccessResponse({
        model: defaultResponse.data.model,
        provider: defaultResponse.data.provider
      });
    }

    return createSuccessResponse({
      model: model,
      provider: model.providerSetting
    });
  } catch (error) {
    console.error('Failed to get conversation settings:', error);
    return createErrorResponse('Failed to get conversation settings');
  }
}