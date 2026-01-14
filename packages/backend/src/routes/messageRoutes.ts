import express from 'express';
import { prisma } from '../lib/prisma';
import { createSuccessResponse, createErrorResponse } from '../lib/response-handler';
import { MessageStatus } from '../types/conversation';

const router = express.Router();

/**
 * Get messages for a conversation
 */
router.get('/:conversationId', async (req, res) => {
  try {
    const { conversationId } = req.params;
    
    const messages = await prisma.message.findMany({
      where: {
        conversationId,
      },
      orderBy: {
        createdAt: 'asc',
      },
    });

    // Format messages
    const formattedMessages = messages.map(msg => ({
      id: msg.id,
      role: msg.role as 'user' | 'assistant',
      content: msg.content,
      createdAt: msg.createdAt,
      status: MessageStatus.Completed
    }));

    return res.json(createSuccessResponse(formattedMessages));
  } catch (error: any) {
    return res.status(500).json(createErrorResponse(`Failed to get messages: ${error.message}`));
  }
});

/**
 * Create a new message
 */
router.post('/', async (req, res) => {
  try {
    const { conversationId, content, role } = req.body;
    
    if (!conversationId || !content || !role) {
      return res.status(400).json(createErrorResponse('Missing required fields: conversationId, content, role'));
    }
    
    if (role !== 'user' && role !== 'assistant') {
      return res.status(400).json(createErrorResponse('Invalid role. Must be "user" or "assistant"'));
    }
    
    const message = await prisma.message.create({
      data: {
        content,
        role,
        conversationId,
      },
    });
    
    return res.status(201).json(createSuccessResponse({
      id: message.id,
      role: message.role as 'user' | 'assistant',
      content: message.content,
      createdAt: message.createdAt,
      status: MessageStatus.Completed
    }));
  } catch (error: any) {
    return res.status(500).json(createErrorResponse(`Failed to create message: ${error.message}`));
  }
});

export default router;