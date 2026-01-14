'use client'

import { Modal, Card, Typography, Space, Tag, Tooltip, Button, Alert, message } from 'antd';
import { LLMProviderEnum } from '@/config/llm-config';
import { CheckCircleOutlined, WarningOutlined, InfoCircleOutlined, LoadingOutlined } from '@ant-design/icons';
import styles from './ProviderStyles.module.css';
import { ProviderModel, ProviderSetting } from '@prisma/client';
import { useState } from 'react';
import { isLocalProvider } from '@/lib/provider-utils';
import ollama from 'ollama/browser'
const { Text, Paragraph } = Typography;

interface PricingInfo {
  input?: number;
  output?: number;
}

interface ModelsModalProps {
  open: boolean;
  provider?: ProviderSetting;
  models?: ProviderModel[];
  onClose: () => void;
}

export default function ModelsModal({ open, provider, models = [], onClose }: ModelsModalProps) {
  const [showInstallGuideFor, setShowInstallGuideFor] = useState<string | null>(null);
  const [installingModel, setInstallingModel] = useState<string | null>(null);
  const [messageApi, contextHolder] = message.useMessage();

  const runInstallCommand = async (modelName: string) => {
    setInstallingModel(modelName);
    try {
      // Start the installation without waiting
      ollama.pull({ model: modelName });
      
      messageApi.success({
        content: `Started installing ${modelName}. This may take several minutes. You can close this window.`,
        duration: 6,
      });
      setShowInstallGuideFor(null);
    } catch (error: any) {
      messageApi.error(`Failed to start ${modelName} installation: ${error?.message || 'Unknown error'}`);
    }
    // Note: We don't clear installing state as the model is still being downloaded
  };

  if (!provider) return null;

  const isLocal = isLocalProvider(provider);

  const getModelStatus = (model: ProviderModel) => {
    if (installingModel === model.name) {
      return (
        <Tooltip title="Installing model...">
          <Tag icon={<LoadingOutlined spin />} color="processing">Installing</Tag>
        </Tooltip>
      );
    }

    if (!model.isInstalled && isLocal) {
      return (
        <Tooltip title="Model needs to be installed">
          <Tag icon={<WarningOutlined />} color="warning">Not Installed</Tag>
        </Tooltip>
      );
    }

    if (model.isInstalled && isLocal) {
      return (
        <Tooltip title="Model is installed">
          <Tag icon={<CheckCircleOutlined />} color="success">Installed</Tag>
        </Tooltip>
      );
    }


    return (
      <Tooltip title="Model is ready to use">
        <Tag icon={<CheckCircleOutlined />} color="success">Active</Tag>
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
          // <Button 
          //   key="install" 
          //   type="primary" 
          //   onClick={() => runInstallCommand(showInstallGuideFor)}
          //   loading={installingModel === showInstallGuideFor}
          // >
          //   Run Install
          // </Button>,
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
      {contextHolder}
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
                actions={isLocalProvider(provider) ? [
                  <Button
                    key="install"
                    type="link"
                    size="small"
                    disabled={model.isInstalled ?? false}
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
                  <Paragraph>
                    {model.description}
                  </Paragraph>
                  <Space direction="vertical" size={1}>
                    {model.modelArgs && (model.modelArgs as any).contextLength && (
                      <Text type="secondary" style={{ fontSize: '12px' }}>
                        Context: {(model.modelArgs as any).contextLength.toLocaleString()} tokens
                      </Text>
                    )}
                    {model.pricing && (
                      <Text type="secondary" style={{ fontSize: '12px' }}>
                        Input: ${(model.pricing as PricingInfo)?.input}/1K tokens
                        {(model.pricing as PricingInfo)?.output && `, Output: $${(model.pricing as PricingInfo)?.output}/1K tokens`}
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