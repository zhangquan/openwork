import express from 'express';
import axios from 'axios';
import { createSuccessResponse, createErrorResponse } from '../lib/response-handler';
import { prisma } from '../lib/prisma';
import type { Message } from '../types/llm';
import type { ChatConfig } from '../types/conversation';

const router = express.Router();

// Configure API base URL
const API_BASE_URL = process.env.PYAPI_URL || 'http://localhost:8000';

/**
 * Extract metrics from message content if available
 * @param content Message content
 * @returns Object with clean content and metrics if available
 */
const extractMetricsFromContent = (content: string): { content: string, metrics?: Record<string, any> } => {
  const metricsMatch = content.match(/<!-- metrics: (.*?) -->/);
  if (!metricsMatch) return { content };
  
  try {
    const metrics = JSON.parse(metricsMatch[1]);
    const cleanContent = content.replace(/\n\n<!-- metrics: (.*?) -->/, '');
    return { content: cleanContent, metrics };
  } catch (error) {
    console.error('Error parsing metrics from content:', error);
    return { content };
  }
};

// Message response type from Python API
interface ApiMessageResponse {
  content: string;
  content_type?: string;
  event?: string;
  messages?: any[] | null;
  metrics?: Record<string, any> | null;
  model?: string;
  run_id?: string;
  agent_id?: string;
  session_id?: string;
}

// Event types from LLM responses
enum EventType {
  ToolCallStarted = 'ToolCallStarted',
  ToolCallComplete = 'ToolCallComplete',
  RunResponse = 'RunResponse',
  Error = 'error',
  MetricsUpdate = 'MetricsUpdate'
}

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

    // Prepare request payload for the Python API
    const requestData = {
      message: message.content,
      user_id: user.id,
      session_id: sessionId,
      embedder_id: embedderId,
      config: {
        ...config,
        modelConfig: {
          ...config?.modelConfig,
          modelId: modelId
        }
      }
    };

    // Create HTTP request to the stream endpoint
    const apiResponse = await axios({
      method: 'post',
      url: `${API_BASE_URL}/api/chat/stream`,
      data: requestData,
      responseType: 'stream'
    });

    let assistantMessage = '';
    let messageMetrics: Record<string, any> = {};
    
    // Forward the stream from Python API to client
    apiResponse.data.on('data', (chunk: Buffer) => {
      try {
        const lines = chunk.toString().split('\n\n');
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const jsonStr = line.substring(6); // Remove 'data: ' prefix
            if (jsonStr.trim()) {
              let data;
              try {
                data = JSON.parse(jsonStr);
              } catch (parseError) {
                console.error('Error parsing JSON from stream:', parseError);
                continue; // Skip this malformed line
              }
              
              if (data.error) {
                res.write(`data: ${JSON.stringify({ 
                  error: data.error, 
                  content: data.error,  // Add content field for frontend error formatting
                  event: EventType.Error 
                })}\n\n`);
                return;
              }
              
              // Store metrics if available
              if (data.metrics) {
                messageMetrics = { ...messageMetrics, ...data.metrics };
                res.write(`data: ${JSON.stringify({ 
                  metrics: data.metrics, 
                  event: EventType.MetricsUpdate,
                  done: false 
                })}\n\n`);
              }

              // Add model info to metrics if available
              if (data.model && !messageMetrics.model) {
                messageMetrics.model = data.model;
              }

              // Add timing info to metrics if needed
              if (data.event === EventType.RunResponse && !messageMetrics.startTime) {
                messageMetrics.startTime = Date.now();
              }
              
              // Handle different event types
              switch (data.event) {
                case EventType.ToolCallStarted:
                  // Safely format tool call data
                  try {
                    // Process tool call started event
                    const toolCallContent = typeof data.content === 'string' ? 
                      data.content : JSON.stringify(data.content, null, 2);
                    
                    assistantMessage += `\n\`\`\`json\n${toolCallContent}\n\`\`\`\n`;
                    res.write(`data: ${JSON.stringify({ 
                      content: toolCallContent, 
                      event: EventType.ToolCallStarted,
                      done: false 
                    })}\n\n`);
                  } catch (toolError) {
                    console.error('Error processing tool call content:', toolError);
                    // Send a fallback message if there's an error
                    res.write(`data: ${JSON.stringify({ 
                      content: "Tool call processing error", 
                      event: EventType.Error,
                      done: false 
                    })}\n\n`);
                  }
                  break;
                
                case EventType.ToolCallComplete:
                  // Process tool call complete event
                  assistantMessage += '\n';
                  res.write(`data: ${JSON.stringify({ 
                    content: '\n', 
                    event: EventType.ToolCallComplete,
                    done: false 
                  })}\n\n`);
                  break;
                
                case EventType.RunResponse:
                  // Process regular response content
                  if (data.content) {
                    assistantMessage += data.content;
                    res.write(`data: ${JSON.stringify({ 
                      content: data.content, 
                      event: EventType.RunResponse,
                      done: false 
                    })}\n\n`);
                  }
                  break;
                
                default:
                  // Handle regular content updates
                  if (data.content) {
                    assistantMessage += data.content;
                    res.write(`data: ${JSON.stringify({ 
                      content: data.content, 
                      done: false 
                    })}\n\n`);
                  }
                  break;
              }
            }
          }
        }
      } catch (error) {
        console.error('Error parsing stream chunk:', error);
        // Send error to client with proper formatting for frontend
        const errorMessage = error instanceof Error ? error.message : 'Error processing stream data';
        res.write(`data: ${JSON.stringify({ 
          error: errorMessage,
          content: errorMessage,  // Add content field for frontend error formatting
          event: EventType.Error 
        })}\n\n`);
      }
    });
    
    apiResponse.data.on('end', async () => {
      // Add end time to metrics
      if (!messageMetrics.endTime) {
        messageMetrics.endTime = Date.now();
      }

      // Calculate duration if we have start and end time
      if (messageMetrics.startTime && messageMetrics.endTime) {
        messageMetrics.duration = messageMetrics.endTime - messageMetrics.startTime;
      }
      
      // Save the assistant's message to the database
      try {
        await prisma.message.create({
          data: {
            content: Object.keys(messageMetrics).length > 0 
              ? `${assistantMessage}\n\n<!-- metrics: ${JSON.stringify(messageMetrics)} -->`
              : assistantMessage,
            role: 'assistant',
            conversationId: sessionId,
          },
        });
      } catch (dbError) {
        console.error('Error saving message to database:', dbError);
      }
      
      // Send final metrics if available
      if (Object.keys(messageMetrics).length > 0) {
        res.write(`data: ${JSON.stringify({ 
          metrics: messageMetrics, 
          event: EventType.MetricsUpdate,
          done: false 
        })}\n\n`);
      }
      
      res.write(`data: ${JSON.stringify({ content: '', done: true })}\n\n`);
      res.end();
    });
    
    apiResponse.data.on('error', (error: Error) => {
      console.error('Stream error:', error);
      res.write(`data: ${JSON.stringify({ error: error.message })}\n\n`);
      res.end();
    });
    
    // Handle client disconnect
    req.on('close', async () => {
      try {
        // Send cancel request to the Python API
        await axios.post(`${API_BASE_URL}/api/chat/cancel`, {
          user_id: user.id,
          session_id: sessionId
        });
      } catch (error) {
        console.error('Error cancelling chat:', error);
      }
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
    
    // Get messages directly from the database
    const messages = await prisma.message.findMany({
      where: { conversationId: sessionId },
      orderBy: { createdAt: 'asc' },
      take: limit
    });
    
    // Extract metrics from message content if present
    const formattedMessages = messages.map(message => {
      const { content, metrics } = extractMetricsFromContent(message.content);
      return {
        id: message.id,
        role: message.role,
        content,
        ...(metrics && { metrics }),
        createdAt: message.createdAt
      };
    });
    
    return res.json(createSuccessResponse(formattedMessages));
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
    
    // Call the Python API to cancel chat
    const response = await axios.post(`${API_BASE_URL}/chat/cancel`, {
      user_id: user.id,
      session_id: sessionId
    });
    
    return res.json(createSuccessResponse(response.data));
  } catch (error: any) {
    return res.status(500).json(createErrorResponse(`Failed to cancel chat: ${error.message}`));
  }
});

export default router;