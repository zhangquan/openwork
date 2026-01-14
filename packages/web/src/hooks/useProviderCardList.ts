import { useState, useEffect, useCallback } from 'react';
import { ProviderSetting } from '@prisma/client';
import { useProviderStore } from '@/store/provider';
import { checkLocalInstalledProviders } from '@/lib/providers/local-provider';
import { ProviderWithModels } from '@/types/provider';

// Define a type that extends ProviderWithModels to include the isInstalled property
export type ExtendedProviderWithModels = ProviderWithModels & {
  isInstalled?: boolean;
};

export function useProviderCardList() {
  const [loading, setLoading] = useState(false);
  const [providers, setProviders] = useState<ExtendedProviderWithModels[]>([]);
  const [availableProviderSettings, setAvailableProviderSettings] = useState<ExtendedProviderWithModels[]>([]);
  const [error, setError] = useState<string | null>(null);
  
  const getProviders = useProviderStore(state => state.getProviders);
  const updateProviderConfig = useProviderStore(state => state.updateProviderConfig);
  
  const loadProviders = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
      // Get all providers
      const providersData = await getProviders();
      
      // Check local installed providers
      const providersWithLocalStatus = await checkLocalInstalledProviders(providersData);
      
      // Cast the result to our extended type
      setProviders(providersWithLocalStatus as ExtendedProviderWithModels[]);
      setAvailableProviderSettings(providersWithLocalStatus as ExtendedProviderWithModels[]);
      setLoading(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load providers');
      setLoading(false);
    }
  }, [getProviders]);
  
  // Load providers on component mount
  useEffect(() => {
    loadProviders();
  }, [loadProviders]);
  
  // Update provider configuration
  const updateProvider = useCallback(async (providerId: string, config: { apiKey?: string; apiEndpoint?: string; isEnabled?: boolean }) => {
    setLoading(true);
    setError(null);
    
    try {
      await updateProviderConfig(providerId, config);
      await loadProviders(); // Reload providers after update
      return { success: true };
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update provider');
      return { success: false, error: err instanceof Error ? err.message : 'Failed to update provider' };
    } finally {
      setLoading(false);
    }
  }, [updateProviderConfig, loadProviders]);
  
  return {
    loading,
    error,
    providers,
    availableProviderSettings,
    loadProviders,
    updateProvider
  };
} 