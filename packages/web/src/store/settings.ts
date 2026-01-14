import { create } from 'zustand';
import { ActionResponse } from '@/lib/response-handler';
import { Settings, ProviderSetting } from '@/types/settings';
import { API_CONFIG } from '@/config/api';

interface SettingsState {
  settings: Settings | null;
  providers: ProviderSetting[];
  loading: boolean;

  // Actions
  setSettings: (settings: Settings | null) => void;
  setProviders: (providers: ProviderSetting[]) => void;
  setLoading: (loading: boolean) => void;

  // API methods
  loadSettings: () => Promise<ActionResponse<Settings>>;
  saveSettings: (settings: Partial<Settings>) => Promise<ActionResponse<Settings>>;
  loadProviders: () => Promise<ActionResponse<ProviderSetting[]>>;
  saveProvider: (provider: Partial<ProviderSetting>) => Promise<ActionResponse<ProviderSetting>>;
  setDefaultConfiguration: () => Promise<ActionResponse<Settings>>;
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  settings: null,
  providers: [],
  loading: false,

  setSettings: (settings) => set({ settings }),
  setProviders: (providers) => set({ providers }),
  setLoading: (loading) => set({ loading }),

  loadSettings: async () => {
    try {
      set({ loading: true });
      const response = await fetch(`${API_CONFIG.BASE_URL}/api/settings`);
      const data = await response.json();
      if (data.success) {
        set({ settings: data.data });
      }
      return data;
    } catch (error) {
      console.error('Failed to load settings:', error);
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  saveSettings: async (settings) => {
    try {
      set({ loading: true });
      const response = await fetch(`${API_CONFIG.BASE_URL}/api/settings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });
      const data = await response.json();
      if (data.success) {
        set({ settings: data.data });
      }
      return data;
    } catch (error) {
      console.error('Failed to save settings:', error);
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  loadProviders: async () => {
    try {
      set({ loading: true });
      const response = await fetch(`${API_CONFIG.BASE_URL}/api/providers`);
      const data = await response.json();
      if (data.success) {
        set({ providers: data.data });
      }
      return data;
    } catch (error) {
      console.error('Failed to load providers:', error);
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  saveProvider: async (provider) => {
    try {
      set({ loading: true });
      const response = await fetch(`${API_CONFIG.BASE_URL}/api/providers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(provider),
      });
      const data = await response.json();
      if (data.success) {
        const providers = get().providers;
        const index = providers.findIndex(p => p.id === data.data.id);
        if (index !== -1) {
          providers[index] = data.data;
        } else {
          providers.push(data.data);
        }
        set({ providers: [...providers] });
      }
      return data;
    } catch (error) {
      console.error('Failed to save provider:', error);
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  setDefaultConfiguration: async () => {
    try {
      set({ loading: true });
      const response = await fetch(`${API_CONFIG.BASE_URL}/api/settings/default`, {
        method: 'POST',
      });
      const data = await response.json();
      if (data.success) {
        set({ settings: data.data });
      }
      return data;
    } catch (error) {
      console.error('Failed to set default configuration:', error);
      throw error;
    } finally {
      set({ loading: false });
    }
  },
})); 