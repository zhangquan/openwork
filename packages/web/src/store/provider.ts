import { create } from 'zustand';
import { ProviderSetting, ProviderModel, ModelType } from '@prisma/client';
import { API_CONFIG } from '@/config/api';

export type ProviderWithModels = ProviderSetting & {
  models: ProviderModel[];
};

export type ProviderModelPair = {
  provider: ProviderSetting;
  model: ProviderModel;
};

interface ProviderState {
  providers: ProviderWithModels[];
  loading: boolean;
  error: string | null;

  // Actions
  setProviders: (providers: ProviderWithModels[]) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;

  // API methods
  getProviders: () => Promise<ProviderWithModels[]>;
  getProviderById: (id: string) => Promise<ProviderSetting>;
  getProviderModelByCombinedId: (combinedId: string) => Promise<ProviderModelPair>;
  getProviderModelByModelId: (modelId: string) => Promise<ProviderModelPair>;
  getProviderModels: (providerId: string) => Promise<ProviderModel[]>;
  getProviderModelsByType: (providerId: string, type: ModelType) => Promise<ProviderModel[]>;
  getDefaultProviderAndModel: () => Promise<ProviderModelPair>;
  updateProviderConfig: (providerId: string, config: { apiKey?: string; apiEndpoint?: string; isEnabled?: boolean }) => Promise<ProviderSetting>;
  isProviderConfigured: (providerId: string) => Promise<boolean>;
}

export const useProviderStore = create<ProviderState>((set, get) => ({
  providers: [],
  loading: false,
  error: null,

  setProviders: (providers) => set({ providers }),
  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),

  getProviders: async () => {
    try {
      set({ loading: true, error: null });
      const response = await fetch(`${API_CONFIG.BASE_URL}/api/providers`);
      const data = await response.json();
      
      if (data.success) {
        set({ providers: data.data });
        return data.data;
      } else {
        set({ error: data.error || 'Failed to get providers' });
        return [];
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to get providers';
      set({ error: errorMessage });
      return [];
    } finally {
      set({ loading: false });
    }
  },

  getProviderById: async (id) => {
    try {
      set({ loading: true, error: null });
      const response = await fetch(`${API_CONFIG.BASE_URL}/api/providers/${id}`);
      const data = await response.json();
      
      if (data.success) {
        return data.data;
      } else {
        set({ error: data.error || 'Failed to get provider' });
        throw new Error(data.error || 'Failed to get provider');
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to get provider';
      set({ error: errorMessage });
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  getProviderModelByCombinedId: async (combinedId) => {
    try {
      set({ loading: true, error: null });
      const response = await fetch(`${API_CONFIG.BASE_URL}/api/providers/model/combined/${combinedId}`);
      const data = await response.json();
      
      if (data.success) {
        return data.data;
      } else {
        set({ error: data.error || 'Failed to get provider model' });
        throw new Error(data.error || 'Failed to get provider model');
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to get provider model';
      set({ error: errorMessage });
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  getProviderModelByModelId: async (modelId) => {
    try {
      set({ loading: true, error: null });
      const response = await fetch(`${API_CONFIG.BASE_URL}/api/providers/model/${modelId}`);
      const data = await response.json();
      
      if (data.success) {
        return data.data;
      } else {
        set({ error: data.error || 'Failed to get provider model' });
        throw new Error(data.error || 'Failed to get provider model');
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to get provider model';
      set({ error: errorMessage });
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  getProviderModels: async (providerId) => {
    try {
      set({ loading: true, error: null });
      const response = await fetch(`${API_CONFIG.BASE_URL}/api/providers/${providerId}/models`);
      const data = await response.json();
      
      if (data.success) {
        return data.data;
      } else {
        set({ error: data.error || 'Failed to get provider models' });
        return [];
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to get provider models';
      set({ error: errorMessage });
      return [];
    } finally {
      set({ loading: false });
    }
  },

  getProviderModelsByType: async (providerId, type) => {
    try {
      set({ loading: true, error: null });
      const response = await fetch(`${API_CONFIG.BASE_URL}/api/providers/${providerId}/models/${type}`);
      const data = await response.json();
      
      if (data.success) {
        return data.data;
      } else {
        set({ error: data.error || 'Failed to get provider models by type' });
        return [];
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to get provider models by type';
      set({ error: errorMessage });
      return [];
    } finally {
      set({ loading: false });
    }
  },

  getDefaultProviderAndModel: async () => {
    try {
      set({ loading: true, error: null });
      const response = await fetch(`${API_CONFIG.BASE_URL}/api/providers/default/model`);
      const data = await response.json();
      
      if (data.success) {
        return data.data;
      } else {
        set({ error: data.error || 'Failed to get default provider and model' });
        throw new Error(data.error || 'Failed to get default provider and model');
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to get default provider and model';
      set({ error: errorMessage });
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  updateProviderConfig: async (providerId, config) => {
    try {
      set({ loading: true, error: null });
      const response = await fetch(`${API_CONFIG.BASE_URL}/api/providers/${providerId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(config),
      });
      
      const data = await response.json();
      
      if (data.success) {
        // Update the provider in the store
        const providers = get().providers;
        const updatedProviders = providers.map(provider => 
          provider.id === providerId 
            ? { ...provider, ...config } 
            : provider
        );
        
        set({ providers: updatedProviders });
        return data.data;
      } else {
        set({ error: data.error || 'Failed to update provider configuration' });
        throw new Error(data.error || 'Failed to update provider configuration');
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to update provider configuration';
      set({ error: errorMessage });
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  isProviderConfigured: async (providerId) => {
    try {
      set({ loading: true, error: null });
      const response = await fetch(`${API_CONFIG.BASE_URL}/api/providers/${providerId}/configured`);
      const data = await response.json();
      
      if (data.success) {
        return data.data;
      } else {
        set({ error: data.error || 'Failed to check if provider is configured' });
        return false;
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to check if provider is configured';
      set({ error: errorMessage });
      return false;
    } finally {
      set({ loading: false });
    }
  },
}));

// Custom hooks for specific provider operations
export function useProviders() {
  const { providers, loading, error, getProviders } = useProviderStore();
  
  // Load providers if not already loaded
  const loadProviders = async () => {
    if (providers.length === 0 && !loading) {
      await getProviders();
    }
    return providers;
  };
  
  return {
    providers,
    loading,
    error,
    loadProviders,
  };
}

export function useDefaultProviderModel() {
  const { loading, error, getDefaultProviderAndModel } = useProviderStore();
  
  return {
    loading,
    error,
    getDefaultProviderAndModel,
  };
}

export function useProviderModels(providerId: string) {
  const { loading, error, getProviderModels } = useProviderStore();
  
  return {
    loading,
    error,
    getProviderModels: () => getProviderModels(providerId),
  };
}

export function useProviderModelsByType(providerId: string, type: ModelType) {
  const { loading, error, getProviderModelsByType } = useProviderStore();
  
  return {
    loading,
    error,
    getProviderModelsByType: () => getProviderModelsByType(providerId, type),
  };
}

export function useProviderConfig(providerId: string) {
  const { loading, error, updateProviderConfig, isProviderConfigured } = useProviderStore();
  
  return {
    loading,
    error,
    updateProviderConfig: (config: { apiKey?: string; apiEndpoint?: string; isEnabled?: boolean }) => 
      updateProviderConfig(providerId, config),
    isProviderConfigured: () => isProviderConfigured(providerId),
  };
} 