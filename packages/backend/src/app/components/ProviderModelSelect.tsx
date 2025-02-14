import { useState, useEffect } from 'react';
import { App, Select, Spin, Tag, Tooltip } from 'antd';
import { useRouter } from 'next/navigation';
import { checkLocalInstalledProviders, getProviderSettings } from '@/app/actions/provider';
import styles from './ModelSelect.module.css';
import { ProviderModel, ProviderSetting, ModelType } from '@prisma/client';
import Link from 'next/link';
import { CloudServerOutlined, SettingOutlined, CheckCircleFilled, ExclamationCircleFilled } from '@ant-design/icons';
import { isLocalProvider } from '@/lib/provider-utils';

interface ProviderModelSelectProps {
  modelId?: number;
  onModelChange?: (provider?: ProviderSetting, model?: ProviderModel ) => void;
  providerId?: number;
  disabled?: boolean;
  showProviderSelect?: boolean;
  type?: ModelType;
}

type ProviderWithModels = ProviderSetting & { models: ProviderModel[] };

export default function ProviderModelSelect({
  modelId,
  onModelChange,
  providerId,
  disabled,
  showProviderSelect = true,
  type = 'llm'
}: ProviderModelSelectProps) {
  const { message } = App.useApp();
  const router = useRouter();
  
  const [selectedProvider, setSelectedProvider] = useState<ProviderWithModels | undefined>();
  const [selectedModel, setSelectedModel] = useState<ProviderModel | undefined>();
  const [providers, setProviders] = useState<ProviderWithModels[]>([]);
  const [loadingProviders, setLoadingProviders] = useState(true);
  const [loadingModels, setLoadingModels] = useState(false);

  // Fetch providers
  useEffect(() => {
    const loadProviders = async () => {
      try {
        const result = await getProviderSettings();
       
        if (result.success&&result.data) {
          if(providerId) {

            const providers = await checkLocalInstalledProviders(result.data);
            const selectedProvider = providers.find(p => p.id === providerId);
           
            setSelectedProvider(selectedProvider);
          }
          if(modelId) {
            const selectedModel = result.data.find(p => p.id === providerId)?.models.find(m => m.id === modelId);
            setSelectedModel(selectedModel);
          }

          setProviders(result.data);
        }
      } catch (error) {
        console.error('Failed to load providers:', error);
      } finally {
        setLoadingProviders(false);
      }
    };
    loadProviders();
  }, [providerId, modelId]);

  const handleProviderChange = (providerId: number) => {
    const provider = providers.find(p => p.id === providerId);
    if (provider) {
      setSelectedProvider(provider);
      setSelectedModel(undefined);
    }
  };

  const handleModelChange = (modelId: number) => {
    const model = selectedProvider?.models.find(m => m.id === modelId);
    if (model) {
      onModelChange?.(selectedProvider, model);
    }
  };

  return (
    <div className={styles.container}>
      {showProviderSelect && (
        <Select
          value={selectedProvider?.id}
          onChange={handleProviderChange}
          disabled={disabled || loadingProviders}
          loading={loadingProviders}
          placeholder={
            <div className={styles.placeholderContent}>
              <CloudServerOutlined className={styles.placeholderIcon} />
              <span>Select a provider</span>
            </div>
          }
          className={`${styles.select} ${styles.providerSelect}`}
          dropdownRender={(menu) => (
            <div className={styles.dropdown}>
              {loadingProviders ? (
                <div className={styles.loadingContainer}>
                  <Spin size="small" />
                  <span>Loading providers...</span>
                </div>
              ) : (
                <>
                  {menu}
                  <div className={styles.divider} />
                  <div className={styles.settingsLink}>
                    <Link href="/settings/providers" className={styles.configLink}>
                      <SettingOutlined />
                      <span>add</span>
                    </Link>
                  </div>
                </>
              )}
            </div>
          )}
        >
          {providers?.filter(provider => provider.isEnabled).map((provider) => {
            const isEnabled = isLocalProvider(provider) ? provider.isInstalled : true;
            return (
              <Select.Option 
                key={provider.id} 
                value={provider.id}
                disabled={!isEnabled}
              >
                <div className={styles.providerOption}>
                  <span className={styles.providerName}>
                    {provider.provider}
                  
                  </span>
                </div>
              </Select.Option>
            );
          })}
        </Select>
      )}
      
      <Select
        value={modelId}
        onChange={(value) => {
          handleModelChange(value);
        }}
        loading={loadingModels}
        disabled={disabled || loadingModels || !selectedProvider}
        placeholder={
          <div className={styles.placeholderContent}>
            <CloudServerOutlined className={styles.placeholderIcon} />
            <span>{selectedProvider ? 'Select a model' : 'Please select a provider first'}</span>
          </div>
        }
        className={`${styles.select} ${styles.modelSelect}`}
        dropdownRender={(menu) => (
          <div className={styles.dropdown}>
            {loadingModels ? (
              <div className={styles.loadingContainer}>
                <Spin size="small" />
                <span>Loading models...</span>
              </div>
            ) : (
              menu
            )}
          </div>
        )}
      >
        {selectedProvider?.models.filter(model => model.type === type).map(model => { 
          const isEnabled = isLocalProvider(selectedProvider) ? model?.isInstalled ?? false : true;
          return (
          <Select.Option
            key={model.id}
            value={model.id}
            disabled={!isEnabled}
          >
            <div className={styles.modelOption}>
              <span className={styles.modelName}>
                {model.displayName || model.name}
               
              </span>
            </div>
          </Select.Option>
          )
        })}
      </Select>
    </div>
  );
} 