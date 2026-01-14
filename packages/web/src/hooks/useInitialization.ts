import { useInitializationStore } from '../store/initialization';

export function useInitialization() {
  const { 
    initialized, 
    loading, 
    error,
    checkInitializationStatus 
  } = useInitializationStore();

  return {
    initialized,
    loading,
    error,
    checkInitialization: async () => {
      const result = await checkInitializationStatus();
      return { success: result.success && result.data?.initialized };
    }
  };
} 