import { create } from 'zustand';
import { IConversation, IMessage, ChatConfig, AgentType, WebSearch, Crawl } from '@/types/conversation';
import { ActionResponse } from '@/lib/response-handler';
import { API_CONFIG } from '@/config/api';

interface ConversationState {
  conversations: IConversation[];
  currentConversation: IConversation | null;
  loading: boolean;
  error: string | null;

  // Actions
  setConversations: (conversations: IConversation[]) => void;
  setCurrentConversation: (conversation: IConversation | null) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;

  // API methods
  fetchConversations: () => Promise<void>;
  fetchConversation: (id: string) => Promise<void>;
  createConversation: (modelId?: string) => Promise<ActionResponse<IConversation>>;
  updateConversation: (id: string, name: string) => Promise<ActionResponse<IConversation>>;
  deleteConversation: (id: string) => Promise<ActionResponse<boolean>>;
  findOrCreateEmptyConversation: () => Promise<ActionResponse<IConversation>>;
  createConversationWithMessage: (content: string, modelId?: string) => Promise<ActionResponse<IConversation>>;
  setModelForConversation: (id: string, modelId: string) => Promise<ActionResponse<IConversation>>;
  saveChatConfig: (id: string, config: ChatConfig) => Promise<ActionResponse<IConversation>>;
  setDefaultChatConfig: (agentType?: string, modelId?: string) => ChatConfig;
}

export const useConversationStore = create<ConversationState>((set, get) => ({
  conversations: [],
  currentConversation: null,
  loading: false,
  error: null,

  setConversations: (conversations) => set({ conversations }),
  setCurrentConversation: (conversation) => set({ currentConversation: conversation }),
  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),

  fetchConversations: async () => {
    try {
      set({ loading: true, error: null });
      const response = await fetch(`${API_CONFIG.BASE_URL}/api/conversations`);
      const data = await response.json() as ActionResponse<IConversation[]>;
      
      if (data.success && data.data) {
        set({ conversations: data.data });
      } else {
        set({ error: data.error || 'Failed to fetch conversations' });
      }
    } catch (error: any) {
      set({ error: error.message || 'Failed to fetch conversations' });
    } finally {
      set({ loading: false });
    }
  },

  fetchConversation: async (id: string) => {
    try {
      set({ loading: true, error: null });
      const response = await fetch(`${API_CONFIG.BASE_URL}/api/conversations/${id}`);
      const data = await response.json() as ActionResponse<IConversation>;
      
      if (data.success && data.data) {
        set({ currentConversation: data.data });
      } else {
        set({ error: data.error || 'Failed to fetch conversation' });
      }
    } catch (error: any) {
      set({ error: error.message || 'Failed to fetch conversation' });
    } finally {
      set({ loading: false });
    }
  },

  createConversation: async () => {
    try {
      set((state)=>{
        return {
          loading:true,
          error:null,
          conversations: state.conversations
        }
      });
      
      // Get default chat configuration
      const defaultChatConfig = get().setDefaultChatConfig(undefined, undefined);
      
      const response = await fetch(`${API_CONFIG.BASE_URL}/api/conversations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          chatConfig: defaultChatConfig 
        }),
      });
      
      const data = await response.json() as ActionResponse<IConversation>;
      
      if (data.success && data.data) {
        set((state) => ({ 
          conversations: [data.data!, ...state.conversations],
          currentConversation: data.data
        }));
      } else {
        set({ error: data.error || 'Failed to create conversation' });
      }
      
      return data;
    } catch (error: any) {
      const errorMsg = error.message || 'Failed to create conversation';
      set({ error: errorMsg });
      return { success: false, error: errorMsg };
    } finally {
      set({ loading: false });
    }
  },

  updateConversation: async (id: string, name: string) => {
    try {
      set({ loading: true, error: null });
      const response = await fetch(`${API_CONFIG.BASE_URL}/api/conversations/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });
      
      const data = await response.json() as ActionResponse<IConversation>;
      
      if (data.success && data.data) {
        set((state) => ({
          conversations: state.conversations.map(conv => 
            conv.id === id ? data.data! : conv
          ),
          currentConversation: state.currentConversation?.id === id 
            ? data.data 
            : state.currentConversation
        }));
      } else {
        set({ error: data.error || 'Failed to update conversation' });
      }
      
      return data;
    } catch (error: any) {
      const errorMsg = error.message || 'Failed to update conversation';
      set({ error: errorMsg });
      return { success: false, error: errorMsg };
    } finally {
      set({ loading: false });
    }
  },

  deleteConversation: async (id: string) => {
    try {
      set({ loading: true, error: null });
      const response = await fetch(`${API_CONFIG.BASE_URL}/api/conversations/${id}`, {
        method: 'DELETE',
      });
      
      const data = await response.json() as ActionResponse<boolean>;
      
      if (data.success) {
        set((state) => ({
          conversations: state.conversations.filter(conv => conv.id !== id),
          currentConversation: state.currentConversation?.id === id 
            ? null 
            : state.currentConversation
        }));
      } else {
        set({ error: data.error || 'Failed to delete conversation' });
      }
      
      return data;
    } catch (error: any) {
      const errorMsg = error.message || 'Failed to delete conversation';
      set({ error: errorMsg });
      return { success: false, error: errorMsg };
    } finally {
      set({ loading: false });
    }
  },

  findOrCreateEmptyConversation: async () => {
    try {
      set({ loading: true, error: null });
      
      // Get default chat configuration
      const defaultChatConfig = get().setDefaultChatConfig();
      
      const response = await fetch(`${API_CONFIG.BASE_URL}/api/conversations/empty`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          chatConfig: defaultChatConfig 
        }),
      });
      
      const data = await response.json() as ActionResponse<IConversation>;
      
      if (data.success && data.data) {
        set((state) => {
          // Check if the conversation already exists in our list
          const exists = state.conversations.some(conv => conv.id === data.data!.id);
          
          return {
            conversations: exists 
              ? state.conversations 
              : [data.data!, ...state.conversations],
            currentConversation: data.data
          };
        });
      } else {
        set({ error: data.error || 'Failed to find or create empty conversation' });
      }
      
      return data;
    } catch (error: any) {
      const errorMsg = error.message || 'Failed to find or create empty conversation';
      set({ error: errorMsg });
      return { success: false, error: errorMsg };
    } finally {
      set({ loading: false });
    }
  },

  createConversationWithMessage: async (content: string, modelId?: string) => {
    try {
      set({ loading: true, error: null });
      
      // Get default chat configuration
      const defaultChatConfig = get().setDefaultChatConfig(undefined, modelId);
      
      const response = await fetch(`${API_CONFIG.BASE_URL}/api/conversations/with-message`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          content, 
          provideModelId: modelId,
          chatConfig: defaultChatConfig
        }),
      });
      
      const data = await response.json() as ActionResponse<IConversation>;
      
      if (data.success && data.data) {
        set((state) => ({ 
          conversations: [data.data!, ...state.conversations],
          currentConversation: data.data
        }));
      } else {
        set({ error: data.error || 'Failed to create conversation with message' });
      }
      
      return data;
    } catch (error: any) {
      const errorMsg = error.message || 'Failed to create conversation with message';
      set({ error: errorMsg });
      return { success: false, error: errorMsg };
    } finally {
      set({ loading: false });
    }
  },

  setModelForConversation: async (id: string, modelId: string) => {
    try {
      set({ loading: true, error: null });
      const response = await fetch(`${API_CONFIG.BASE_URL}/api/conversations/${id}/model`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provideModelId: modelId }),
      });
      
      const data = await response.json() as ActionResponse<IConversation>;
      
      if (data.success && data.data) {
        set((state) => ({
          conversations: state.conversations.map(conv => 
            conv.id === id ? data.data! : conv
          ),
          currentConversation: state.currentConversation?.id === id 
            ? data.data 
            : state.currentConversation
        }));
      } else {
        set({ error: data.error || 'Failed to set model for conversation' });
      }
      
      return data;
    } catch (error: any) {
      const errorMsg = error.message || 'Failed to set model for conversation';
      set({ error: errorMsg });
      return { success: false, error: errorMsg };
    } finally {
      set({ loading: false });
    }
  },

  saveChatConfig: async (id: string, config: ChatConfig) => {
    try {
      set({ loading: true, error: null });
      const response = await fetch(`${API_CONFIG.BASE_URL}/api/conversations/${id}/config`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config),
      });
      
      const data = await response.json() as ActionResponse<IConversation>;
      
      if (data.success && data.data) {
        set((state) => ({
          conversations: state.conversations.map(conv => 
            conv.id === id ? data.data! : conv
          ),
          currentConversation: state.currentConversation?.id === id 
            ? data.data 
            : state.currentConversation
        }));
      } else {
        set({ error: data.error || 'Failed to save chat config' });
      }
      
      return data;
    } catch (error: any) {
      const errorMsg = error.message || 'Failed to save chat config';
      set({ error: errorMsg });
      return { success: false, error: errorMsg };
    } finally {
      set({ loading: false });
    }
  },

  setDefaultChatConfig: (agentType?: string, modelId?: string): ChatConfig => {
    // Default to AGENT type if not specified
    const type: AgentType = agentType as AgentType || AgentType.AGENT;
    const model = modelId || 'alibaba:qwen-max'
    
    // Base configuration common to all agent types
    const baseConfig = {
      agent: type,
      modelConfig: {
        modelId: model,
        num_ctx: 4096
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
  },
})); 