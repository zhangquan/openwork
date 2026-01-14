import express from 'express';
import { prisma } from '../lib/prisma';
import { createSuccessResponse, createErrorResponse } from '../lib/response-handler';
import { DEFAULT_CONVERSATION_TITLE } from '../lib/constants';
import { getDefaultProviderAndModel } from '../app/actions/provider';
import type { ChatConfig } from '../types/conversation';
import { AgentType, WebSearch, Crawl } from '../types/conversation';

const router = express.Router();

/**
 * Helper function to set default chat configuration
 */
const setDefaultChatConfig = (agentType?: string, modelId?: string): ChatConfig => {
  // Default to AGENT type if not specified
  const type: AgentType = agentType as AgentType || AgentType.AGENT;
  const model = modelId || 'alibaba:qwen-max';
  
  // Base configuration common to all agent types
  const baseConfig = {
    agent: type,
    modelConfig: {
      modelId: model,
      num_ctx: 4096,
      temperature: 0.7,
      top_p: 1.0,
      presence_penalty: 0.0,
      frequency_penalty: 0.0
    }
  };

  // Agent-specific configurations
  switch (type) {
    case AgentType.CHAT:
      return {
        ...baseConfig,
        tools: {}
      };
    
    case AgentType.RAG:
      return {
        ...baseConfig,
        tools: {
          knowledge: true,
          memory: true,
          webSearch: undefined,
          newspaper: undefined
        }
      };
    
    case AgentType.AGENT:
      return {
        ...baseConfig,
        tools: {
          knowledge: true,
          webSearch: WebSearch.GOOGLE_SEARCH,
          newspaper: true,
          crawl: Crawl.CRAWL4AI,
          memory: true
        }
      };
    
    default:
      return {
        ...baseConfig,
        tools: {
          knowledge: true
        }
      };
  }
};

/**
 * Get all conversations
 */
router.get('/', async (req, res) => {
  try {
    const conversations = await prisma.conversation.findMany({
      orderBy: {
        updatedAt: 'desc',
      },
    });

    const formattedConversations = conversations.map(conv => ({
      ...conv,
      name: conv.name || '',
      createdAt: conv.createdAt.toISOString(),
      updatedAt: conv.updatedAt.toISOString(),
    }));

    return res.json(createSuccessResponse(formattedConversations));
  } catch (error: any) {
    return res.status(500).json(createErrorResponse(`Failed to get conversations: ${error.message}`));
  }
});

/**
 * Create a new conversation
 */
router.post('/', async (req, res) => {
  try {
   

  

    // Use the setDefaultChatConfig helper function
    const chatConfig = setDefaultChatConfig(undefined, undefined);

    const conversation = await prisma.conversation.create({
      data: {
        name: DEFAULT_CONVERSATION_TITLE,
        chatConfig: chatConfig as any
      }
    });

    return res.status(201).json(createSuccessResponse(conversation));
  } catch (error: any) {
    return res.status(500).json(createErrorResponse(`Failed to create conversation: ${error.message}`));
  }
});

/**
 * Get a specific conversation by ID
 */
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const conversation = await prisma.conversation.findUnique({
      where: { id },
      include: {
        messages: true
      }
    });

    if (!conversation) {
      return res.status(404).json(createErrorResponse('Conversation not found'));
    }

    return res.json(createSuccessResponse(conversation));
  } catch (error: any) {
    return res.status(500).json(createErrorResponse(`Failed to get conversation: ${error.message}`));
  }
});

/**
 * Update a conversation
 */
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name } = req.body;
    
    const conversation = await prisma.conversation.update({
      where: { id },
      data: { name },
    });

    return res.json(createSuccessResponse({
      ...conversation,
      createdAt: conversation.createdAt.toISOString(),
      updatedAt: conversation.updatedAt.toISOString(),
    }));
  } catch (error: any) {
    return res.status(500).json(createErrorResponse(`Failed to update conversation: ${error.message}`));
  }
});

/**
 * Delete a conversation
 */
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    await prisma.message.deleteMany({
      where: { conversationId: id },
    });

    await prisma.conversation.delete({
      where: { id },
    });

    return res.json(createSuccessResponse(true));
  } catch (error: any) {
    return res.status(500).json(createErrorResponse(`Failed to delete conversation: ${error.message}`));
  }
});

/**
 * Find or create an empty conversation
 */
router.get('/empty', async (req, res) => {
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
      return res.json(createSuccessResponse({
        ...emptyConversation,
        createdAt: emptyConversation.createdAt.toISOString(),
        updatedAt: emptyConversation.updatedAt.toISOString(),
      }));
    }

    // Get default provider and model
    const defaultResponse = await getDefaultProviderAndModel();
    if (!defaultResponse.success) {
      return res.status(400).json(createErrorResponse(defaultResponse.error || 'Failed to get default provider and model'));
    }

    const { provider, model } = defaultResponse.data;
    const modelId = `${provider.provider}:${model.name}`;

    // Use the setDefaultChatConfig helper function
    const chatConfig = setDefaultChatConfig(undefined, modelId);

    const newConversation = await prisma.conversation.create({
      data: {
        name: 'New Chat',
        chatConfig: chatConfig as any
      }
    });

    return res.status(201).json(createSuccessResponse({
      ...newConversation,
      createdAt: newConversation.createdAt.toISOString(),
      updatedAt: newConversation.updatedAt.toISOString(),
    }));
  } catch (error: any) {
    return res.status(500).json(createErrorResponse(`Failed to create new conversation: ${error.message}`));
  }
});

/**
 * Create a conversation with a message
 */
router.post('/with-message', async (req, res) => {
  try {
    const { content, provideModelId, agentType } = req.body;
    let modelId = provideModelId;

    if (!modelId) {
      const defaultResponse = await getDefaultProviderAndModel();
      if (!defaultResponse.success) {
        return res.status(400).json(createErrorResponse(defaultResponse.error || 'Failed to get default provider and model'));
      }
      const { provider, model } = defaultResponse.data;
      modelId = `${provider.provider}:${model.name}`;
    }

    // Use the setDefaultChatConfig helper function
    const chatConfig = setDefaultChatConfig(agentType, modelId);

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

    return res.status(201).json(createSuccessResponse({
      ...conversation,
      createdAt: conversation.createdAt.toISOString(),
      updatedAt: conversation.updatedAt.toISOString(),
    }));
  } catch (error: any) {
    return res.status(500).json(createErrorResponse(`Failed to create conversation with message: ${error.message}`));
  }
});

/**
 * Set model for a conversation
 */
router.put('/:id/model', async (req, res) => {
  try {
    const { id } = req.params;
    const { provideModelId } = req.body;
    
    const conversation = await prisma.conversation.findUnique({
      where: { id }
    });

    if (!conversation) {
      return res.status(404).json(createErrorResponse('Conversation not found'));
    }

    const chatConfig = conversation.chatConfig as any || {};
    const modelConfig = chatConfig.modelConfig || {};
    
    modelConfig.modelId = provideModelId;
    
    chatConfig.modelConfig = modelConfig;

    const updatedConversation = await prisma.conversation.update({
      where: { id },
      data: {
        chatConfig: chatConfig
      }
    });

    return res.json(createSuccessResponse(updatedConversation));
  } catch (error: any) {
    return res.status(500).json(createErrorResponse(`Failed to set model for conversation: ${error.message}`));
  }
});

/**
 * Save chat config for a conversation
 */
router.put('/:id/config', async (req, res) => {
  try {
    const { id } = req.params;
    const config = req.body as ChatConfig;
    
    const conversation = await prisma.conversation.update({
      where: { id },
      data: {
        chatConfig: config as any
      }
    });

    return res.json(createSuccessResponse(conversation));
  } catch (error: any) {
    return res.status(500).json(createErrorResponse(`Failed to save chat config: ${error.message}`));
  }
});

export default router;