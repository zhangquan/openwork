import { create } from 'zustand';
import { ActionResponse } from '@/lib/response-handler';
import { User } from '@/types/user';
import { API_CONFIG } from '@/config/api';

interface UserState {
  user: User | null;
  loading: boolean;

  // Actions
  setUser: (user: User | null) => void;
  setLoading: (loading: boolean) => void;

  // API methods
  loadCurrentUser: () => Promise<ActionResponse<User>>;
  updateUser: (userData: Partial<User>) => Promise<ActionResponse<User>>;
  createUser: (userData: Partial<User>) => Promise<ActionResponse<User>>;
}

export const useUserStore = create<UserState>((set, get) => ({
  user: null,
  loading: false,

  setUser: (user) => set({ user }),
  setLoading: (loading) => set({ loading }),

  loadCurrentUser: async () => {
    try {
      set({ loading: true });
      const response = await fetch(`${API_CONFIG.BASE_URL}/api/users/current`);
      const data = await response.json();
      if (data.success) {
        set({ user: data.data });
      }
      return data;
    } catch (error) {
      console.error('Failed to load current user:', error);
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  updateUser: async (userData) => {
    try {
      set({ loading: true });
      const response = await fetch(`${API_CONFIG.BASE_URL}/api/users`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userData),
      });
      const data = await response.json();
      if (data.success) {
        set({ user: data.data });
      }
      return data;
    } catch (error) {
      console.error('Failed to update user:', error);
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  createUser: async (userData) => {
    try {
      set({ loading: true });
      const response = await fetch(`${API_CONFIG.BASE_URL}/api/users`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userData),
      });
      const data = await response.json();
      if (data.success) {
        set({ user: data.data });
      }
      return data;
    } catch (error) {
      console.error('Failed to create user:', error);
      throw error;
    } finally {
      set({ loading: false });
    }
  },
})); 