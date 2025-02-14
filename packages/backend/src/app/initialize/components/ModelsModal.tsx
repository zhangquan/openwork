import { Modal, Card, Typography, Space, Tag, Tooltip, Button, Alert } from 'antd';
import { LLMProviderEnum } from '@/config/llm-config';
import { CheckCircleOutlined, WarningOutlined, InfoCircleOutlined } from '@ant-design/icons';
import styles from '../styles/InitializationFlow.module.css';
import { ProviderSetting } from '@prisma/client';
import { useState } from 'react';

const { Text, Paragraph } = Typography;

interface ModelData {
  id: number;
  name: string;
  displayName: string;
  description: string;
  type: string;
  contextLength: number;
  pricing: any;
  isEnabled: boolean;
  isInstalled: boolean;
}

interface ModelsModalProps {
  open: boolean;
  provider?: ProviderSetting;
  models?: ModelData[];
  onClose: () => void;
}

export default function ModelsModal({ open, provider, models = [], onClose }: ModelsModalProps) {
  const [showInstallGuideFor, setShowInstallGuideFor] = useState<string | null>(null);

  if (!provider) return null;

  const isLocalProvider = provider.provider === LLMProviderEnum.OLLAMA;

  const getModelStatus = (model: ModelData) => {
    if (!model.isInstalled && isLocalProvider) {
      return (
        <Tooltip title="Model needs to be installed">
          <Tag icon={<WarningOutlined />} color="warning">Not Installed</Tag>
        </Tooltip>
      );
    }
    if (model.isEnabled) {
      return (
        <Tooltip title="Model is ready to use">
          <Tag icon={<CheckCircleOutlined />} color="success">Active</Tag>
        </Tooltip>
      );
    }
    return (
      <Tooltip title="Model is installed but not enabled">
        <Tag color="default">Disabled</Tag>
      </Tooltip>
    );
  };

  const InstallationGuideModal = () => {
    if (!showInstallGuideFor) return null;
    
    return (
      <Modal
        title="Installation Guide"
        open={!!showInstallGuideFor}
        onCancel={() => setShowInstallGuideFor(null)}
        footer={[
          <Button key="close" onClick={() => setShowInstallGuideFor(null)}>
            Close
          </Button>
        ]}
      >
        <div>
          <Typography.Title level={5}>Installing {showInstallGuideFor}</Typography.Title>
          <p>To install this model, run the following command in your terminal:</p>
          <pre style={{ 
            background: '#f5f5f5', 
            padding: '16px', 
            borderRadius: '8px',
            overflow: 'auto'
          }}>
            ollama pull {showInstallGuideFor}
          </pre>
          <Alert
            message="Note"
            description="After installation, refresh this page to see the updated status."
            type="info"
            showIcon
            style={{ marginTop: '16px' }}
          />
        </div>
      </Modal>
    );
  };

  return (
    <>
      <Modal
        title={`Available Models - ${provider.provider}`}
        open={open}
        onCancel={onClose}
        footer={null}
        width={800}
      >
        <div className={styles.modelsGrid}>
          {models.length === 0 ? (
            <div className={styles.noModels}>
              <Text type="secondary">No models available for this provider.</Text>
            </div>
          ) : (
            models.map(model => (
              <Card 
                key={model.id} 
                size="small" 
                className={styles.modelCard}
                actions={isLocalProvider ? [
                  <Button 
                    key="install" 
                    type="link" 
                    size="small"
                    disabled={model.isInstalled}
                    onClick={() => setShowInstallGuideFor(model.name)}
                  >
                    {model.isInstalled ? 'Installed' : 'Install'}
                  </Button>
                ] : undefined}
              >
                <div className={styles.modelCardContent}>
                  <div className={styles.modelHeader}>
                    <Text strong>{model.displayName || model.name}</Text>
                    {getModelStatus(model)}
                  </div>
                  <Paragraph type="secondary" style={{ fontSize: '12px', margin: '8px 0' }}>
                    {model.description}
                  </Paragraph>
                  <Space direction="vertical" size={1}>
                    {model.contextLength && (
                      <Text type="secondary" style={{ fontSize: '12px' }}>
                        Context: {model.contextLength.toLocaleString()} tokens
                      </Text>
                    )}
                    {model.pricing && (
                      <Text type="secondary" style={{ fontSize: '12px' }}>
                        Input: ${model.pricing.input}/1K tokens
                        {model.pricing.output && `, Output: $${model.pricing.output}/1K tokens`}
                      </Text>
                    )}
                  </Space>
                </div>
              </Card>
            ))
          )}
        </div>
      </Modal>
      <InstallationGuideModal />
    </>
  );
} 