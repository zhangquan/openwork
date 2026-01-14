'use client';

import { useState } from 'react';
import { Row, Col, Card, Typography, Modal, message, Button } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { LLMProviderEnum, ProviderConfig } from '@/config/llm-config';
import ProviderCard from './ProviderCard';
import styles from './ProviderStyles.module.css';
import { ProviderSetting } from '@prisma/client';
import { isLocalProvider } from '@/lib/provider-utils';
import { useProviderCardList, ExtendedProviderWithModels } from '@/hooks';
const { Text } = Typography;


interface ProviderCardListProps {
  onComplete?: () => void;
}

// Simplified ProviderConfigForm component
function ProviderConfigForm({ 
  initProvider, 
  onCancel, 
  onSave, 
  loading, 
  availableProviders 
}: { 
  initProvider?: ExtendedProviderWithModels; 
  onCancel: () => void; 
  onSave: (values: ProviderSetting) => void; 
  loading: boolean;
  availableProviders: ExtendedProviderWithModels[];
}) {
  // This is a placeholder component
  // In a real implementation, you would have a form with fields for the provider configuration
  return (
    <div>
      <Button onClick={onCancel}>Cancel</Button>
      <Button 
        type="primary" 
        loading={loading} 
        onClick={() => {
          if (initProvider) {
            onSave(initProvider as ProviderSetting);
          }
        }}
      >
        Save
      </Button>
    </div>
  );
}

export default function ProviderCardList({ onComplete }: ProviderCardListProps) {
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [editingProvider, setEditingProvider] = useState<ExtendedProviderWithModels | undefined>();
  const { 
    loading, 
    providers, 
    availableProviderSettings, 
    loadProviders, 
    updateProvider 
  } = useProviderCardList();

  const handleModalCancel = () => {
    setIsModalVisible(false);
    setEditingProvider(undefined);
  };

  const handleModalSave = async (values: ProviderSetting) => {
    const { id, apiKey, apiEndpoint, isEnabled } = values;
    
    if (!id) return;
    
    const result = await updateProvider(id, {
      apiKey: apiKey || undefined,
      apiEndpoint: apiEndpoint || undefined,
      isEnabled
    });
    
    if (result.success) {
      message.success('Provider configuration saved');
      setIsModalVisible(false);
      setEditingProvider(undefined);
      
      if (onComplete) {
        onComplete();
      }
    } else {
      message.error(result.error || 'Failed to save provider configuration');
    }
  };

  const handleShowProviderForm = (provider?: ExtendedProviderWithModels) => {
    setEditingProvider(provider);
    setIsModalVisible(true);
  };

  return (
    <>
      <Row gutter={[16, 16]}>
        {providers.map(provider => (
          <Col key={provider.id} xs={24} sm={12} md={8} lg={8}>
            <ProviderCard
              provider={provider}
              onRemove={() => loadProviders()}
              onConfigure={() => handleShowProviderForm(provider)}
            />
          </Col>
        ))}
        
        {availableProviderSettings.length > 0 && (
          <Col xs={24} sm={12} md={8} lg={8}>
            <Card 
              className={styles.addProviderCard}
              onClick={() => handleShowProviderForm()}
              hoverable
            >
              <div className={styles.addProviderContent}>
                <PlusOutlined className={styles.addIcon} />
                <Text>Add Provider</Text>
              </div>
            </Card>
          </Col>
        )}
      </Row>

      <Modal
        title={editingProvider ? `Edit ${editingProvider.provider}` : "Add Provider"}
        open={isModalVisible}
        onCancel={handleModalCancel}
        footer={null}
        destroyOnClose
      >
        <ProviderConfigForm
          initProvider={editingProvider}
          onCancel={handleModalCancel}
          onSave={handleModalSave}
          loading={loading}
          availableProviders={availableProviderSettings}
        />
      </Modal>
    </>
  );
} 