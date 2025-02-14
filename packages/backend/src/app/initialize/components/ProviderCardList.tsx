'use client';

import { useState, useEffect } from 'react';
import { Row, Col, Card, Typography, Modal, message } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { LLMProviderEnum, ProviderConfig } from '@/config/llm-config';
import ProviderCard from './ProviderCard';
import ProviderConfigForm from '@/app/settings/components/ProviderConfigForm';
import styles from '../styles/InitializationFlow.module.css';
import { getProviderSettings, updateProviderConfig, checkLocalInstalledProviders } from '@/app/actions/provider';
import { loadOrCreateInitializationSetting } from '@/app/actions/initialization';
import { ProviderSetting, ProviderModel } from '@prisma/client';
import { isLocalProvider } from '@/lib/provider-utils';

const { Text } = Typography;

interface ProviderCardListProps {
  onComplete?: () => void;
}

export default function ProviderCardList({ onComplete }: ProviderCardListProps) {
  const [loading, setLoading] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [editingProvider, setEditingProvider] = useState<ProviderSetting & { models: ProviderModel[] } | undefined>();
  const [providers, setProviders] = useState<ProviderSetting[]>([]);
  const [localInstalledProviders, setLocalInstalledProviders] = useState<LLMProviderEnum[]>([]);
  const [availableProviderSettings, setAvailableProviderSettings] = useState<ProviderSetting[]>([]);

  useEffect(() => {
    loadProviders();
  }, []);

  const loadProviders = async () => {
    try {
      setLoading(true);
      const result = await getProviderSettings();
      if (result.success && result.data) {
        const providers = result.data
        // check local installed providers
        const localInstalledProviders = await checkLocalInstalledProviders(providers);
        console.log('localInstalledProviders', localInstalledProviders);
        setLocalInstalledProviders(localInstalledProviders.map(p => p.provider as LLMProviderEnum));
        const availableSettings = providers.filter(p => !p.isEnabled);
        setAvailableProviderSettings(availableSettings);


        const providersWithModels = providers.map(provider => {
          if (isLocalProvider(provider)) {
            const installedModels = localInstalledProviders.find(p => p.provider === provider.provider)?.models;
            return {
              ...provider,
              models: provider.models.map(model => ({
                ...model,
                isInstalled: installedModels?.some(p => p.name === model.name)
              }))
            }
          }
          else {
            return provider;
          }

        });

        setProviders(providersWithModels);



      }
    } catch (error) {
      console.error('Failed to load providers:', error);
      message.error('Failed to load providers');
    } finally {
      setLoading(false);
    }
  };

  const handleModalCancel = () => {
    setIsModalVisible(false);
    setEditingProvider(undefined);
  };

  const handleModalSave = async (values: ProviderSetting) => {
    setLoading(true);
    try {
      const result = await updateProviderConfig(values.id, {
        apiKey: values.apiKey || undefined,
        apiEndpoint: values.apiEndpoint || undefined,
        isEnabled: values.isEnabled
      });

      if (result.success) {
        message.success('Provider configuration saved successfully');
        await loadProviders();

        // Save to initialization settings
        const initResult = await loadOrCreateInitializationSetting();
        if (!initResult.success) {
          throw new Error(initResult.error || 'Failed to save initialization settings');
        }

        setIsModalVisible(false);
        setEditingProvider(undefined);
        onComplete?.();
      } else {
        throw new Error(result.error || 'Failed to save provider configuration');
      }
    } catch (error) {
      console.error('Failed to save provider:', error);
      message.error(error instanceof Error ? error.message : 'Failed to save provider configuration');
    } finally {
      setLoading(false);
    }
  };

  const handleShowProviderForm = (provider?: ProviderSetting) => {
    setEditingProvider(provider);
    setIsModalVisible(true);
  };

  const isProviderInstalled = (provider: ProviderSetting): boolean => {
    if (isLocalProvider(provider)) {

      let isInstalled = localInstalledProviders.some(p => p === provider.provider);
      console.log('isInstalled', isInstalled);
      return isInstalled;
    }
    // For remote providers, check if they have API key and endpoint configured
    return Boolean(provider.apiKey && provider.apiEndpoint);
  }

  const handleRemoveProvider = async (provider: ProviderSetting) => {
    setLoading(true);
    // reload list
    await loadProviders();
    setLoading(false);
  }

  return (
    <>
      <Row gutter={[16, 16]} className={styles.providerGrid}>
        {providers.filter(p => p.isEnabled).map(provider => (
          <Col xs={24} sm={12} key={provider.id}>
            <ProviderCard
              provider={provider}
              isInstalledOrConfigure={isProviderInstalled(provider)}
              onRemove={() => handleRemoveProvider(provider)}
            />
          </Col>
        ))}
        <Col xs={24} sm={12} md={8}>
          <Card
            hoverable
            className={styles.addProviderCard}
            onClick={() => handleShowProviderForm()}
          >
            <div className={styles.addProviderContent}>
              <PlusOutlined style={{ fontSize: 24 }} />
              <div>Add Provider</div>
              <Text type="secondary" style={{ fontSize: 12, marginTop: 8 }}>
                {availableProviderSettings.length} available
              </Text>
            </div>
          </Card>
        </Col>
      </Row>

      <Modal
        title={editingProvider ? `Configure ${editingProvider.provider}` : 'Add Provider'}
        open={isModalVisible}
        onCancel={handleModalCancel}
        footer={null}
        width={600}
      >
        <ProviderConfigForm
          onCancel={handleModalCancel}
          onSave={handleModalSave}
          loading={loading}
          initProvider={editingProvider}
          availableProviders={availableProviderSettings}
        />
      </Modal>
    </>
  );
} 