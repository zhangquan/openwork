# Web Store Hooks

This directory contains Zustand store hooks for managing application state.

## Available Stores

### Initialization Store

The initialization store manages the application's initialization state and provides methods for checking initialization status, loading settings, and completing the initialization process.

```typescript
import { 
  useInitializationStatus, 
  useInitializationSettings, 
  useCompleteInitialization 
} from '@/store/initialization';

// Check initialization status
const { initialized, loading, checkStatus } = useInitializationStatus();

// Load or create settings
const { settings, user, loading, loadSettings, saveInitialSettings } = useInitializationSettings();

// Complete initialization
const { loading, error, completeInitialization } = useCompleteInitialization();
```

### Settings Store

The settings store manages application settings and provides methods for loading and saving settings.

```typescript
import { useSettingsStore } from '@/store/settings';

const { 
  settings, 
  providers, 
  loading, 
  loadSettings, 
  saveSettings, 
  loadProviders, 
  saveProvider 
} = useSettingsStore();
```

### User Store

The user store manages user data and provides methods for loading and updating user information.

```typescript
import { useUserStore } from '@/store/user';

const { 
  user, 
  loading, 
  loadCurrentUser, 
  updateUser, 
  createUser 
} = useUserStore();
```

### Provider Store

The provider store manages AI provider settings and models.

```typescript
import { 
  useProviderStore, 
  useProviders, 
  useDefaultProviderModel, 
  useProviderModels 
} from '@/store/provider';

// Get all providers
const { providers, loading, getProviders } = useProviderStore();

// Use the providers hook
const { providers, loading, error, refetch } = useProviders();

// Get default provider and model
const { provider, model, loading, error } = useDefaultProviderModel();

// Get models for a specific provider
const { models, loading, error } = useProviderModels('provider-id');
```

## Best Practices

1. Use the specific hooks exported from each store file rather than accessing the store directly
2. Handle loading and error states appropriately in your components
3. Use server-side state management when possible
4. Minimize client-side state
5. Use React Query for server state management when appropriate 