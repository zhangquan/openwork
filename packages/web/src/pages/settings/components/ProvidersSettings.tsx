import { useState, useEffect } from 'react';
import { Card, Button, Table, Tag, Typography, App } from 'antd';
import { PlusOutlined, EditOutlined, ApiOutlined } from '@ant-design/icons';
import { useProviderStore } from '@/store/provider';
import { ProviderSetting } from '@prisma/client';
import ProviderConfigForm from './ProviderConfigForm';
import styles from './Settings.module.css';

const { Title, Text } = Typography;

export default function ProvidersSettings() {
  const { message } = App.useApp();
  const [loading, setLoading] = useState(true);
  const [showProviderForm, setShowProviderForm] = useState(false);
  const [editingProvider, setEditingProvider] = useState<ProviderSetting | null>(null);
  const [providers, setProviders] = useState<ProviderSetting[]>([]);
  const { getProviders, updateProviderConfig } = useProviderStore();

  useEffect(() => {
    const loadProviders = async () => {
      try {
        setLoading(true);
        const result = await getProviders();
        setProviders(result);
      } catch (error) {
        console.error('Failed to load providers:', error);
        message.error('Failed to load providers');
      } finally {
        setLoading(false);
      }
    };
    loadProviders();
  }, [message, getProviders]);

  const handleSaveProvider = async (values: any) => {
    try {
      setLoading(true);
      await updateProviderConfig(values.id, {
        apiKey: values.apiKey || undefined,
        apiEndpoint: values.apiEndpoint || undefined,
        isEnabled: true
      });
      
      message.success('Provider saved successfully');
      setShowProviderForm(false);
      setEditingProvider(null);
      
      // Refresh the provider list
      const result = await getProviders();
      setProviders(result);
    } catch (error) {
      console.error('Failed to save provider:', error);
      message.error('Failed to save provider');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className={styles.header}>
        <div className={styles.headerTitle}>
          <Title level={2}>
            <ApiOutlined /> AI Providers
          </Title>
          <Text type="secondary" className={styles.headerDescription}>
            Configure and manage your AI service providers
          </Text>
        </div>
      </div>

      <Card
        className={styles.section}
        bordered={false}
        extra={
          !showProviderForm && (
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => {
                setEditingProvider(null);
                setShowProviderForm(true);
              }}
            >
              Add Provider
            </Button>
          )
        }
      >
        {showProviderForm ? (
          <ProviderConfigForm
            onCancel={() => {
              setShowProviderForm(false);
              setEditingProvider(null);
            }}
            onSave={handleSaveProvider}
            initProvider={editingProvider}
            availableProviders={providers}
          />
        ) : (
          <Table
            dataSource={providers}
            loading={loading}
            columns={[
              {
                title: 'Provider',
                dataIndex: 'provider',
                key: 'provider',
              },
              {
                title: 'API Endpoint',
                dataIndex: 'apiEndpoint',
                key: 'apiEndpoint',
                render: (text) => text || '-',
              },
              {
                title: 'Status',
                key: 'status',
                render: (_, record) => (
                  <Tag color={record.isEnabled ? 'green' : 'red'}>
                    {record.isEnabled ? 'Enabled' : 'Disabled'}
                  </Tag>
                ),
              },
              {
                title: 'Actions',
                key: 'actions',
                render: (_, record) => (
                  <Button
                    icon={<EditOutlined />}
                    onClick={() => {
                      setEditingProvider(record);
                      setShowProviderForm(true);
                    }}
                  >
                    Edit
                  </Button>
                ),
              },
            ]}
          />
        )}
      </Card>
    </div>
  );
} 