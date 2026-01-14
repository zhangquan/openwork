import { create } from 'zustand';
import { Message, ChatConfig } from '@/types/chat';
import { ActionResponse } from '@/lib/response-handler';
import { API_CONFIG } from '@/config/api';

interface ChatState {
  messages: Message[];
  newMessage: Message | null;
  loading: boolean;
  currentConversationId: string | null;
  chatConfig: ChatConfig | null;
  
  // Actions
  setMessages: (messages: Message[]) => void;
  addMessage: (message: Message) => void;
  setNewMessage: (message: Message | null) => void;
  updateNewMessageContent: (content: string) => void;
  setLoading: (loading: boolean) => void;
  setCurrentConversationId: (id: string | null) => void;
  setChatConfig: (config: ChatConfig | null) => void;
  
  // API methods
  streamChat: (sessionId: string, message: Message, config?: ChatConfig) => Promise<void>;
  getChatHistory: (sessionId?: string, limit?: number) => Promise<ActionResponse<Array<any>>>;
  cancelChat: (sessionId: string) => Promise<ActionResponse<{success: boolean, message: string}>>;
  createConversationWithMessage: (content: string, modelId?: string) => Promise<ActionResponse<any>>;
}

export const useChatStore = create<ChatState>((set, get) => ({
  messages: [],
  newMessage: null,
  loading: false,
  currentConversationId: null,
  chatConfig: null,

  setMessages: (messages) => set({ messages }),
  addMessage: (message) => set((state) => ({ messages: [...state.messages, message] })),
  setNewMessage: (message) => set({ newMessage: message }),
  updateNewMessageContent: (content) => set((state) => {
    if (!state.newMessage) return state;
    return { newMessage: { ...state.newMessage, content } };
  }),
  setLoading: (loading) => set({ loading }),
  setCurrentConversationId: (id) => set({ currentConversationId: id }),
  setChatConfig: (config) => set({ chatConfig: config }),

  streamChat: async (sessionId: string, message: Message, config?: ChatConfig) => {
    try {
      set({ loading: true });
      
      // Add user message to state immediately
      get().addMessage(message);

      // Format the request body to match what the Python API expects
      const requestBody: {
        message: string;
        user_id: string;
        session_id: string;
        config?: ChatConfig;
      } = {
        message: message.content,
        user_id: 'current_user', // This should be replaced with actual user ID
        session_id: sessionId,
      };

      // Add config if provided
      if (config) {
        requestBody.config = config;
      }

      // Use Python API endpoint for streaming chat
      const response = await fetch(`${API_CONFIG.PYAPI_URL}/api/chat/stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to stream chat: ${errorText}`);
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error('No reader available');

      // Initialize the assistant message in newMessage
      get().setNewMessage({ role: 'assistant', content: '' });
      
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const text = new TextDecoder().decode(value);
        const lines = text.split('\n');

        for (const line of lines) {
          if (!line.trim() || !line.startsWith('data: ')) continue;
          
          try {
            const lineData = line.slice(5);
            const data = JSON.parse(lineData);
            const currentContent = get().newMessage?.content || '';
            console.log(data)
            if(data.event == 'ToolCallStarted'){
              // Only wrap tool call content in code blocks
              const funCallContent = '\n```json\n' + data.content + '\n```\n';
              get().updateNewMessageContent(currentContent + funCallContent);
            }
            else if(data.event == 'ToolCallComplete') {
              // Add a separator after tool call ends if needed
              get().updateNewMessageContent(currentContent + '\n');
            }
            else if (data.event == 'RunResponse') {
              // Regular response content should not be wrapped in code blocks
              get().updateNewMessageContent(currentContent + data.content);
            }
            else if(data.event == 'error'){
              // Format error message with markdown for better visibility
              const errorContent = '\n> ⚠️ **Error:** ' + data.content + '\n';
              get().updateNewMessageContent(currentContent + errorContent);
            }
           
   
          } catch (parseError) {
            console.error('Error parsing SSE data:', parseError, 'Raw line:', line);
            // Continue processing other lines even if one fails
          }
        }
      }

      // When streaming is complete, add the newMessage to messages and clear newMessage
      const finalMessage = get().newMessage;
      if (finalMessage) {
        get().addMessage(finalMessage);
        get().setNewMessage(null);
      }
    } catch (error) {
      console.error('Stream chat error:', error);
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  getChatHistory: async (sessionId?: string, limit: number = 50) => {
    try {
      const response = await fetch(`${API_CONFIG.PYAPI_URL}/api/chat/history/${sessionId}?limit=${limit}`);
      const data = await response.json();
      return {
        success: true,
        data: data,
        message: 'Chat history retrieved successfully'
      };
    } catch (error) {
      console.error('Get chat history error:', error);
      return {
        success: false,
        data: [],
        message: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  },

  cancelChat: async (sessionId: string) => {
    try {
      // Use Python API endpoint for canceling chat
      const response = await fetch(`${API_CONFIG.PYAPI_URL}/api/chat/cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: 'current_user', // This should be replaced with actual user ID
          session_id: sessionId
        }),
      });
      
      const data = await response.json();
      return {
        success: data.success,
        data: data,
        message: data.message
      };
    } catch (error) {
      console.error('Cancel chat error:', error);
      return {
        success: false,
        data: { success: false, message: error instanceof Error ? error.message : 'Unknown error' },
        message: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  },

  createConversationWithMessage: async (content: string, modelId?: string) => {
    try {
      // Generate a new session ID for the conversation
      const sessionId = `session_${Date.now()}`;
      
      // Create a user message
      const userMessage: Message = { role: 'user' as const, content };
      
      // Use the stream endpoint to start a conversation
      await get().streamChat(sessionId, userMessage, {
        modelConfig: {
          modelId: modelId || 'qwen:qwen-max'
        }
      });
      
      // Set the current conversation ID
      get().setCurrentConversationId(sessionId);
      
      return {
        success: true,
        data: { id: sessionId },
        message: 'Conversation created successfully'
      };
    } catch (error) {
      console.error('Create conversation error:', error);
      return {
        success: false,
        data: null,
        message: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  },
})); 