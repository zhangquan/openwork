import { create } from 'zustand';
import { ActionResponse } from '@/lib/response-handler';
import { User, UserPreferences } from '@/types/user';
import { API_CONFIG } from '@/config/api';

interface InitializationState {
  initialized: boolean;
  user: User | null;
  userPreferences: UserPreferences | null;
  loading: boolean;
  error: string | null;

  // Actions
  setInitialized: (initialized: boolean) => void;
  setUser: (user: User | null) => void;
  setUserPreferences: (preferences: UserPreferences | null) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;

  // API methods
  checkInitializationStatus: () => Promise<ActionResponse<{ initialized: boolean; message: string }>>;
  loadUser: () => Promise<ActionResponse<User>>;
  completeInitialization: (data: { username: string; displayName?: string; theme?: 'light' | 'dark' }) => Promise<ActionResponse<User>>;
}

export const useInitializationStore = create<InitializationState>((set, get) => ({
  initialized: false,
  user: null,
  userPreferences: null,
  loading: false,
  error: null,

  setInitialized: (initialized) => set({ initialized }),
  setUser: (user) => set({ user }),
  setUserPreferences: (preferences) => set({ userPreferences: preferences }),
  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),

  checkInitializationStatus: async () => {
    try {
      set({ loading: true, error: null });
      const response = await fetch(`${API_CONFIG.BASE_URL}/api/initialization/status`);
      const data = await response.json();
      
      if (data.success) {
        set({ initialized: data.data.initialized });
      }
      
      return data;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to check initialization status';
      set({ error: errorMessage });
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  loadUser: async () => {
    try {
      set({ loading: true, error: null });
      const response = await fetch(`${API_CONFIG.BASE_URL}/api/user`);
      const data = await response.json();
      
      if (data.success) {
        set({ 
          user: data.data,
          initialized: true,
          userPreferences: {
            theme: (data.data.theme as 'light' | 'dark') || 'light',
            language: 'en-US',
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
          }
        });
      }
      
      return data;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to load user';
      set({ error: errorMessage });
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  completeInitialization: async (data) => {
    try {
      set({ loading: true, error: null });
      
      const userData = {
        username: data.username,
        displayName: data.displayName || data.username,
        theme: data.theme || 'light'
      };
      
      const response = await fetch(`${API_CONFIG.BASE_URL}/api/initialization/complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userData),
      });
      
      const responseData = await response.json();
      
      if (responseData.success) {
        set({ 
          user: responseData.data,
          initialized: true,
          userPreferences: {
            theme: (responseData.data.theme as 'light' | 'dark') || 'light',
            language: 'en-US',
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
          }
        });
      }
      
      return responseData;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to complete initialization';
      set({ error: errorMessage });
      throw error;
    } finally {
      set({ loading: false });
    }
  },
}));

// Custom hooks for specific initialization functionality
export function useInitializationStatus() {
  const { initialized, loading, checkInitializationStatus } = useInitializationStore();
  
  return {
    initialized,
    loading,
    checkStatus: checkInitializationStatus
  };
}

export function useUser() {
  const { user, userPreferences, loading, loadUser } = useInitializationStore();
  
  return {
    user,
    userPreferences,
    loading,
    loadUser
  };
}

export function useCompleteInitialization() {
  const { loading, error, completeInitialization } = useInitializationStore();
  
  return {
    loading,
    error,
    completeInitialization
  };
}

export function useUserPreferences() {
  const { userPreferences, setUserPreferences } = useInitializationStore();
  
  return {
    userPreferences,
    setUserPreferences
  };
} 