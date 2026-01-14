import { useState, useEffect, useCallback } from 'react';
import { ProviderSetting, ProviderModel, ModelType } from '@prisma/client';
import { 
  useProviderStore, 
  useProviders, 
  useDefaultProviderModel,
  useProviderModels,
  useProviderModelsByType,
  useProviderConfig,
  ProviderModelPair
} from '@/store/provider';

// Re-export the hooks from the store for convenience
export { 
  useProviders, 
  useDefaultProviderModel,
  useProviderModels,
  useProviderModelsByType,
  useProviderConfig
};

// Hook to get a provider by ID with loading state
export function useProvider(providerId: string) {
  const [provider, setProvider] = useState<ProviderSetting | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const getProviderById = useProviderStore(state => state.getProviderById);

  const fetchProvider = useCallback(async () => {
    if (!providerId) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const data = await getProviderById(providerId);
      setProvider(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch provider');
    } finally {
      setLoading(false);
    }
  }, [providerId, getProviderById]);

  useEffect(() => {
    fetchProvider();
  }, [fetchProvider]);

  return { provider, loading, error, refetch: fetchProvider };
}

// Hook to get a provider model by combined ID (provider:model)
export function useProviderModelByCombinedId(combinedId: string | null) {
  const [providerModel, setProviderModel] = useState<ProviderModelPair | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const getProviderModelByCombinedId = useProviderStore(state => state.getProviderModelByCombinedId);

  const fetchProviderModel = useCallback(async () => {
    if (!combinedId) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const data = await getProviderModelByCombinedId(combinedId);
      setProviderModel(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch provider model');
    } finally {
      setLoading(false);
    }
  }, [combinedId, getProviderModelByCombinedId]);

  useEffect(() => {
    fetchProviderModel();
  }, [fetchProviderModel]);

  return { providerModel, loading, error, refetch: fetchProviderModel };
}

// Hook to get a provider model by model ID
export function useProviderModelByModelId(modelId: string | null) {
  const [providerModel, setProviderModel] = useState<ProviderModelPair | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const getProviderModelByModelId = useProviderStore(state => state.getProviderModelByModelId);

  const fetchProviderModel = useCallback(async () => {
    if (!modelId) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const data = await getProviderModelByModelId(modelId);
      setProviderModel(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch provider model');
    } finally {
      setLoading(false);
    }
  }, [modelId, getProviderModelByModelId]);

  useEffect(() => {
    fetchProviderModel();
  }, [fetchProviderModel]);

  return { providerModel, loading, error, refetch: fetchProviderModel };
}

// Hook to get the default provider and model
export function useDefaultProvider() {
  const [defaultProviderModel, setDefaultProviderModel] = useState<ProviderModelPair | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const getDefaultProviderAndModel = useProviderStore(state => state.getDefaultProviderAndModel);

  const fetchDefaultProvider = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
      const data = await getDefaultProviderAndModel();
      setDefaultProviderModel(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch default provider and model');
    } finally {
      setLoading(false);
    }
  }, [getDefaultProviderAndModel]);

  useEffect(() => {
    fetchDefaultProvider();
  }, [fetchDefaultProvider]);

  return { defaultProviderModel, loading, error, refetch: fetchDefaultProvider };
}

// Hook to get all models for a provider
export function useModelsForProvider(providerId: string | null) {
  const [models, setModels] = useState<ProviderModel[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const getProviderModels = useProviderStore(state => state.getProviderModels);

  const fetchModels = useCallback(async () => {
    if (!providerId) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const data = await getProviderModels(providerId);
      setModels(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch provider models');
    } finally {
      setLoading(false);
    }
  }, [providerId, getProviderModels]);

  useEffect(() => {
    fetchModels();
  }, [fetchModels]);

  return { models, loading, error, refetch: fetchModels };
}

// Hook to get models of a specific type for a provider
export function useModelsByType(providerId: string | null, type: ModelType) {
  const [models, setModels] = useState<ProviderModel[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const getProviderModelsByType = useProviderStore(state => state.getProviderModelsByType);

  const fetchModelsByType = useCallback(async () => {
    if (!providerId) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const data = await getProviderModelsByType(providerId, type);
      setModels(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch provider models by type');
    } finally {
      setLoading(false);
    }
  }, [providerId, type, getProviderModelsByType]);

  useEffect(() => {
    fetchModelsByType();
  }, [fetchModelsByType]);

  return { models, loading, error, refetch: fetchModelsByType };
}

// Hook to update provider configuration
export function useUpdateProviderConfig(providerId: string | null) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const updateProviderConfig = useProviderStore(state => state.updateProviderConfig);

  const updateConfig = useCallback(async (config: { apiKey?: string; apiEndpoint?: string; isEnabled?: boolean }) => {
    if (!providerId) return null;
    
    setLoading(true);
    setError(null);
    setSuccess(false);
    
    try {
      const data = await updateProviderConfig(providerId, config);
      setSuccess(true);
      return data;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update provider configuration');
      return null;
    } finally {
      setLoading(false);
    }
  }, [providerId, updateProviderConfig]);

  return { updateConfig, loading, error, success };
}

// Hook to check if a provider is configured
export function useIsProviderConfigured(providerId: string | null) {
  const [isConfigured, setIsConfigured] = useState<boolean>(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const checkIsProviderConfigured = useProviderStore(state => state.isProviderConfigured);

  const checkConfigured = useCallback(async () => {
    if (!providerId) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const configured = await checkIsProviderConfigured(providerId);
      setIsConfigured(configured);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to check if provider is configured');
    } finally {
      setLoading(false);
    }
  }, [providerId, checkIsProviderConfigured]);

  useEffect(() => {
    checkConfigured();
  }, [checkConfigured]);

  return { isConfigured, loading, error, refetch: checkConfigured };
} 