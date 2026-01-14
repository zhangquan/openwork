import express from 'express';
import { createSuccessResponse, createErrorResponse } from './response-handler';
import { RPCClient } from './grpc-client';
import { prisma } from './prisma';
import type { Message } from '../types/llm';
import type { ChatConfig } from '../types/conversation';

const router = express.Router();

// RPC response type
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

// Chat RPC client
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

// Create a singleton instance of the chat client
const chatClient = new ChatRPCClient();

/**
 * Stream chat response
 */
router.post('/stream', async (req, res) => {
  try {
    const { sessionId, message, config } = req.body;
    
    if (!sessionId || !message) {
      return res.status(400).json(createErrorResponse('Session ID and message are required'));
    }
    
    // Get the current user
    const user = await prisma.user.findFirst();
    
    if (!user) {
      return res.status(404).json(createErrorResponse('User not found'));
    }
    
    // Set up SSE
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    
    // Get model ID from config or use default
    let modelId = config?.modelConfig?.modelId;
    
    if (!modelId) {
      const settings = await prisma.settings.findFirst({
        where: { userId: user.id }
      });
      modelId = settings?.llmModelId || undefined;
    }
    
    // Get embedder ID
    const settings = await prisma.settings.findFirst({
      where: { userId: user.id }
    });
    const embedderId = settings?.embeddingModelId;
    
    // Create a new message in the database
    await prisma.message.create({
      data: {
        content: message.content,
        role: 'user',
        conversationId: sessionId,
      },
    });
    
    // Stream the response
    const stream = await chatClient.stream(
      message.content,
      user.id,
      sessionId,
      modelId,
      embedderId,
      config
    );
    
    let assistantMessage = '';
    
    stream.on('data', (data: RPCMessageResponse) => {
      if (data.event === 'error') {
        res.write(`data: ${JSON.stringify({ error: data.content })}\n\n`);
        return;
      }
      
      assistantMessage += data.content;
      res.write(`data: ${JSON.stringify({ content: data.content, done: false })}\n\n`);
    });
    
    stream.on('end', async () => {
      // Save the assistant's message to the database
      await prisma.message.create({
        data: {
          content: assistantMessage,
          role: 'assistant',
          conversationId: sessionId,
        },
      });
      
      res.write(`data: ${JSON.stringify({ content: '', done: true })}\n\n`);
      res.end();
    });
    
    stream.on('error', (error) => {
      console.error('Stream error:', error);
      res.write(`data: ${JSON.stringify({ error: error.message })}\n\n`);
      res.end();
    });
    
    // Handle client disconnect
    req.on('close', () => {
      chatClient.cancelChat(user.id, sessionId).catch(console.error);
    });
  } catch (error: any) {
    console.error('Chat stream error:', error);
    return res.status(500).json(createErrorResponse(`Failed to stream chat: ${error.message}`));
  }
});

/**
 * Get chat history
 */
router.get('/history/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const limit = parseInt(req.query.limit as string) || 50;
    
    // Get the current user
    const user = await prisma.user.findFirst();
    
    if (!user) {
      return res.status(404).json(createErrorResponse('User not found'));
    }
    
    const history = await chatClient.getChatHistory(user.id, sessionId, limit);
    
    return res.json(createSuccessResponse(history));
  } catch (error: any) {
    return res.status(500).json(createErrorResponse(`Failed to get chat history: ${error.message}`));
  }
});

/**
 * Cancel ongoing chat
 */
router.post('/cancel/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;
    
    // Get the current user
    const user = await prisma.user.findFirst();
    
    if (!user) {
      return res.status(404).json(createErrorResponse('User not found'));
    }
    
    const result = await chatClient.cancelChat(user.id, sessionId);
    
    return res.json(createSuccessResponse(result));
  } catch (error: any) {
    return res.status(500).json(createErrorResponse(`Failed to cancel chat: ${error.message}`));
  }
});

export default router;