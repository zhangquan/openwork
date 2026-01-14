import { useState, useCallback } from 'react';
import { ProviderSetting } from '@prisma/client';
import { useProviderStore } from '@/store/provider';
import { checkLocalInstalledProviders } from '@/lib/providers/local-provider';

export function useProviderStep() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const getProviders = useProviderStore(state => state.getProviders);
  
  // This replaces the hasOneProviderConfigured action
  const checkProviderConfiguration = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
      // Get all providers
      const providers = await getProviders();
      
      // Check local installed providers
      const providersWithLocalStatus = await checkLocalInstalledProviders(providers);
      
      // Check if at least one provider is configured
      const hasConfigured = providersWithLocalStatus.some(provider => {
        // For local providers, check if they're installed and enabled
        if (provider.provider === 'ollama' || provider.provider === 'local') {
          return provider.isEnabled && provider.models.some(model => model.isInstalled);
        }
        // For API providers, check if they have an API key and are enabled
        return provider.isEnabled && !!provider.apiKey;
      });
      
      setLoading(false);
      return { success: hasConfigured, error: hasConfigured ? null : 'No provider configured' };
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to check provider configuration');
      setLoading(false);
      return { success: false, error: 'Failed to check provider configuration' };
    }
  }, [getProviders]);
  
  return {
    loading,
    error,
    checkProviderConfiguration
  };
} 