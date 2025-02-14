import { Card, Typography, Space, Button, Badge, Tooltip, Tag, Modal, Form, message } from 'antd';
import { SettingOutlined, AppstoreOutlined, CheckCircleFilled, WarningFilled, LoadingOutlined, DeleteOutlined } from '@ant-design/icons';
import { LLMProviderEnum, ProviderConfig } from '@/config/llm-config';
import { getProviderIcon, getProviderName, getProviderDescription } from '@/lib/provider-utils';
import { useState, useEffect, useCallback } from 'react';
import ModelsModal from './ModelsModal';
import ProviderConfigForm from '@/app/settings/components/ProviderConfigForm';
import { updateProviderConfig, getProviderModels } from '@/app/actions/provider';
import { ProviderSetting, ProviderModel } from '@prisma/client';
import styles from '../styles/InitializationFlow.module.css';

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

interface ProviderCardProps {
  provider: ProviderSetting&{models:ProviderModel[]};
  onConfigure?: () => void;
  onRemove?: () => void;
  onClick?: () => void;
  isSelected?: boolean;
  isInstalledOrConfigure?: boolean;
}

interface StatusConfig {
  status: 'processing' | 'warning' | 'success' | 'default';
  title: string;
  text: string;
  icon?: React.ReactNode;
}

export default function ProviderCard({
  provider,
  onConfigure,
  onRemove,
  onClick,
  isSelected,
  isInstalledOrConfigure = false,
}: ProviderCardProps) {
  const [showModels, setShowModels] = useState(false);
  const [showConfig, setShowConfig] = useState(false);
  const [loading, setLoading] = useState(false);
 
  
  const ProviderIcon = getProviderIcon(provider.provider as LLMProviderEnum);
  const providerName = getProviderName(provider.provider as LLMProviderEnum);
  const providerDescription = getProviderDescription(provider.provider as LLMProviderEnum);
  const isLocalProvider = provider.isLocal;



  const handleConfigClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowConfig(true);
  };

  const handleModelsClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowModels(true);
  };

  const handleConfigSave = async (values: ProviderSetting) => {
    try {
      setLoading(true);
      const result = await updateProviderConfig(values.id, {
        apiKey: values.apiKey || undefined,
        apiEndpoint: values.apiEndpoint || undefined,
        isEnabled: true
      });
      
      if (result.success) {
        message.success('Provider configuration saved successfully');
        setShowConfig(false);
        onConfigure?.();
      } else {
        throw new Error(result.error || 'Failed to save configuration');
      }
    } catch (error) {
      console.error('Failed to save configuration:', error);
      message.error(error instanceof Error ? error.message : 'Failed to save configuration');
    } finally {
      setLoading(false);
    }
  };

  const handleDisableProvider = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      setLoading(true);
      const result = await updateProviderConfig(provider.id, {
        isEnabled: false
      });
      
      if (result.success) {
        message.success('Provider disabled successfully');
        onRemove?.();
      } else {
        throw new Error(result.error || 'Failed to disable provider');
      }
    } catch (error) {
      console.error('Failed to disable provider:', error);
      message.error(error instanceof Error ? error.message : 'Failed to disable provider');
    } finally {
      setLoading(false);
    }
  };

  const getStatusConfig = (): StatusConfig => {
    if (loading) {
      return {
        status: 'processing',
        title: 'Loading provider data',
        text: 'Loading',
        icon: <LoadingOutlined spin />
      };
    }

    if (!isInstalledOrConfigure) {
      return {
        status: 'warning',
        title: isLocalProvider ? 'Local provider is not installed' : 'Remote provider is not configured',
        text: isLocalProvider ? 'Not Installed' : 'Not Configured',
        icon: <WarningFilled style={{ color: '#faad14' }} />
      };
    }
    else {
      return {
        status: 'success',
        title: isLocalProvider ? 'Local provider is installed and ready' : 'Remote provider is configured and ready',
        text: isLocalProvider ? 'Installed' : 'Configured',
        icon: <CheckCircleFilled style={{ color: '#52c41a' }} />
      };
    }

  
  };

  const statusConfig = getStatusConfig();

  const renderStatusBadge = () => (
    <Tooltip title={statusConfig.title}>
      <Badge 
        status={statusConfig.status}
        text={
          <Space>
            {statusConfig.icon}
            {statusConfig.text}
          </Space>
        }
      />
    </Tooltip>
  );

  return (
    <>
      <Card 
        hoverable
        className={`${styles.providerCard} ${isSelected ? styles.selectedCard : ''}`}
        onClick={onClick}
        bodyStyle={{ 
          height: '100%', 
          display: 'flex', 
          flexDirection: 'column',
          padding: '24px',
          background: 'var(--ant-bg-elevated)',
          position: 'relative'
        }}
        bordered={false}
      >
        <div className={styles.deleteButtonWrapper} onClick={e => e.stopPropagation()}>
          <Tooltip title="Disable Provider">
            <Button
              type="text"
              danger
              size="small"
              onClick={handleDisableProvider}
              icon={<DeleteOutlined style={{ fontSize: '16px' }} />}
              loading={loading}
              className={styles.disableButton}
              style={{ 
                border: 'none', 
                padding: '4px', 
                height: '24px', 
                transition: 'all 0.3s'
              }}
            />
          </Tooltip>
        </div>
        <div className={styles.providerCardContent}>
          <div className={styles.providerHeader}>
            <Space align="center" style={{ marginBottom: 12 }}>
              <div className={styles.iconWrapper}>
                <ProviderIcon style={{ fontSize: 24, color: 'var(--ant-primary-color)' }} />
              </div>
              <div>
                <Text strong style={{ fontSize: 16, display: 'block', marginBottom: 4 }}>{providerName}</Text>
                <div>{renderStatusBadge()}</div>
              </div>
            </Space>
            <Paragraph type="secondary" style={{ 
              fontSize: 13, 
              marginBottom: 16,
              opacity: 0.85,
              lineHeight: '1.5'
            }}>
              {providerDescription}
            </Paragraph>
          </div>

          <div style={{ marginTop: 'auto' }}>
            <Space size="middle" className={styles.providerActions}>
              <Button 
                type={provider.isEnabled ? "default" : "primary"}
                size="middle"
                onClick={handleConfigClick}
                icon={<SettingOutlined />}
                className={styles.providerButton}
                loading={loading}
                style={{ 
                  minWidth: '120px',
                  height: '36px',
                  borderRadius: '6px',
                  fontWeight: 500
                }}
              >
                {provider.isEnabled ? 'Configure' : 'Setup'}
              </Button>
              <Button
                type="default"
                size="middle"
                onClick={handleModelsClick}
                icon={<AppstoreOutlined />}
                className={styles.providerButton}
                loading={loading}
                disabled={!provider.isEnabled}
                style={{ 
                  minWidth: '120px',
                  height: '36px',
                  borderRadius: '6px',
                  fontWeight: 500
                }}
              >
                Models {provider.models?.length ? `(${provider.models.length})` : ''}
              </Button>
            </Space>
          </div>
        </div>
      </Card>

      <ModelsModal
        open={showModels}
        provider={provider}
        onClose={() => setShowModels(false)}
        models={provider.models}
      />

      <Modal
        title={`Configure ${providerName}`}
        open={showConfig}
        onCancel={() => setShowConfig(false)}
        footer={null}
        width={600}
      >
        <ProviderConfigForm
          onCancel={() => setShowConfig(false)}
          onSave={handleConfigSave}
          loading={loading}
          initProvider={provider}
          availableProviders={[provider]}
        />
      </Modal>
    </>
  );
}