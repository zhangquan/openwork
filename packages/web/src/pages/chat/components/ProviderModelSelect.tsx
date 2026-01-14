import { useState, useEffect, useMemo, useCallback } from 'react';
import { App, Dropdown, Button, Spin, Space } from 'antd';
import type { MenuProps } from 'antd';
import { Link } from 'react-router-dom';
import { CloudServerOutlined, SettingOutlined, DownOutlined } from '@ant-design/icons';
import { useProviderStore } from '@/store/provider';
import { checkLocalInstalledProviders } from '@/lib/providers/local-provider';
import { isLocalProvider } from '@/lib/provider-utils';
import { ProviderModel, ModelType } from '@prisma/client';
import { ProviderWithModels } from '@/types/provider';
import styles from './ModelSelect.module.css';

const LAST_MODEL_KEY = 'last_selected_model';

interface ProviderModelSelectProps {
  provideModelId?: string; // format: providerName:modelName
  onModelChange?: (providerModelId: string) => void;
  disabled?: boolean;
  showProviderSelect?: boolean;
  type?: ModelType;
}

interface SelectedModelInfo {
  providerId: string;
  modelId: string;
  providerName: string;
  modelName: string;
}

// Custom hook for localStorage operations
const useModelStorage = () => {
  const getLastSelectedModel = useCallback((): SelectedModelInfo | null => {
    if (typeof window === 'undefined') return null;
    const stored = localStorage.getItem(LAST_MODEL_KEY);
    return stored ? JSON.parse(stored) : null;
  }, []);

  const saveLastSelectedModel = useCallback((provider: ProviderWithModels, model: ProviderModel) => {
    if (typeof window === 'undefined') return;
    localStorage.setItem(LAST_MODEL_KEY, JSON.stringify({
      providerId: provider.id,
      modelId: model.id,
      providerName: provider.provider,
      modelName: model.name
    }));
  }, []);

  return { getLastSelectedModel, saveLastSelectedModel };
};

export default function ProviderModelSelect({
  provideModelId,
  onModelChange,
  disabled,
  showProviderSelect = true,
  type = 'llm'
}: ProviderModelSelectProps) {
  const { message } = App.useApp();
  const [loading, setLoading] = useState(true);
  const [selectedProvider, setSelectedProvider] = useState<ProviderWithModels | undefined>();
  const [selectedModel, setSelectedModel] = useState<ProviderModel | undefined>();
  const [menuItems, setMenuItems] = useState<MenuProps['items']>([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  
  const getProviders = useProviderStore(state => state.getProviders);
  const { getLastSelectedModel, saveLastSelectedModel } = useModelStorage();

  // Parse provideModelId to get provider and model names
  const [providerName, ...modelParts] = provideModelId?.split(':') ?? [];
  const modelName = modelParts?.join(':');

  // Load providers and prepare menu items
  useEffect(() => {
    const loadProviders = async () => {
      try {
        setLoading(true);
        const providersData = await getProviders();
        const providersWithModels = await checkLocalInstalledProviders(providersData) as ProviderWithModels[];
        
        // Transform providers into menu items format
        const items: MenuProps['items'] = providersWithModels
          .filter(provider => provider.isEnabled)
          .map(provider => {
            const isProviderEnabled = isLocalProvider(provider) ? provider.isInstalled : true;
            
            // Filter models by type and check if they're installed for local providers
            const modelItems = provider.models
              .filter(model => model.type === type)
              .map(model => {
                const isModelEnabled = isLocalProvider(provider) 
                  ? model?.isInstalled ?? false 
                  : true;
                
                return {
                  key: `${provider.id}:${model.id}`,
                  label: (
                    <div className={styles.modelOption}>
                      <span className={styles.modelName}>{model.displayName || model.name}</span>
                    </div>
                  ),
                  disabled: !isModelEnabled || !isProviderEnabled,
                  className: !isModelEnabled || !isProviderEnabled ? styles.disabledItem : '',
                  onClick: () => handleModelSelect(provider, model)
                };
              });
            
            if (modelItems.length === 0) return null;
            
            return {
              key: provider.id,
              type: 'group',
              label: <div className={styles.sectionTitle}>{provider.provider}</div>,
              children: modelItems
            };
          })
          .filter(Boolean) as MenuProps['items'];
        
        setMenuItems(items);
        
        // Initialize selection
        if (providerName && providersWithModels.length > 0) {
          const provider = providersWithModels.find(
            p => p.provider.toLowerCase() === providerName.toLowerCase()
          );
          
          if (provider && modelName) {
            const model = provider.models.find(
              m => m.name.toLowerCase() === modelName.toLowerCase()
            );
            
            if (model) {
              setSelectedProvider(provider);
              setSelectedModel(model);
            }
          }
        } else if (providersWithModels.length > 0) {
          const lastSelected = getLastSelectedModel();
          if (lastSelected) {
            const provider = providersWithModels.find(p => p.id === lastSelected.providerId);
            if (provider) {
              const model = provider.models.find(m => m.id === lastSelected.modelId);
              if (model) {
                setSelectedProvider(provider);
                setSelectedModel(model);
              }
            }
          }
        }
      } catch (error) {
        console.error('Failed to load providers:', error);
      } finally {
        setLoading(false);
      }
    };
    
    loadProviders();
  }, [getProviders, providerName, modelName, type, getLastSelectedModel]);

  // Handle model selection
  const handleModelSelect = (provider: ProviderWithModels, model: ProviderModel) => {
    setSelectedProvider(provider);
    setSelectedModel(model);
    onModelChange?.(`${provider.provider}:${model.name}`);
    saveLastSelectedModel(provider, model);
    setDropdownOpen(false); // Close dropdown after selection
  };

  // Render dropdown content
  const dropdownContent = (
    <div className={styles.dropdown}>
      {loading ? (
        <div className={styles.loadingContainer}>
          <Spin size="small" />
          <span>Loading models...</span>
        </div>
      ) : (
        <>
          <div className={styles.modelList}>
            {menuItems && menuItems.length > 0 ? (
              <div>
                {menuItems.map((item) => {
                  if (!item) return null;
                  const { key, type, label, children } = item as any;
                  return (
                    <div key={key}>
                      {label}
                      {children && (
                        <div>
                          {children.map((child: any) => (
                            <div 
                              key={child.key} 
                              className={`${styles.modelItem} ${child.disabled ? styles.disabledItem : ''}`}
                              onClick={child.disabled ? undefined : child.onClick}
                            >
                              {child.label}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div style={{ padding: '12px', color: 'rgba(0,0,0,0.45)' }}>
                No models available
              </div>
            )}
          </div>
          <div className={styles.divider} />
          <div className={styles.settingsLink}>
            <Link to="/settings/providers" className={styles.configLink}>
              <SettingOutlined />
              <span>Configure providers</span>
            </Link>
          </div>
        </>
      )}
    </div>
  );

  return (
    <div className={styles.container}>
      <Dropdown 
        dropdownRender={() => dropdownContent}
        trigger={['click']}
        disabled={disabled || loading}
        getPopupContainer={(triggerNode) => triggerNode.parentNode as HTMLElement}
        placement="bottomLeft"
        overlayStyle={{ minWidth: '240px' }}
        open={dropdownOpen}
        onOpenChange={setDropdownOpen}
      >
        <Button 
          className={styles.dropdownTrigger}
          disabled={disabled || loading}
        >
          <div className={styles.selectionContent}>
            {selectedProvider && selectedModel ? (
              <>
                <span className={styles.providerName}>{selectedProvider.provider}</span>
                <span className={styles.separator}>:</span>
                <span className={styles.modelName}>{selectedModel.displayName || selectedModel.name}</span>
              </>
            ) : (
              <Space>
                <CloudServerOutlined className={styles.placeholderIcon} />
                <span>Select a model</span>
              </Space>
            )}
          </div>
          <DownOutlined className={styles.dropdownArrow} />
        </Button>
      </Dropdown>
    </div>
  );
} 