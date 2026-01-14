import { useState, useEffect } from 'react';
import { Card, Typography, Space, Button, App } from 'antd';
import { RobotOutlined } from '@ant-design/icons';
import { useProviderStore } from '@/store/provider';
import { ProviderSetting, ProviderModel } from '@prisma/client';
import ProviderCardList from '../providers/ProviderCardList';
import styles from './Settings.module.css';

const { Title, Text } = Typography;

export default function ModelsSettings() {
  const { message } = App.useApp();
  const [loading, setLoading] = useState(true);
  const [providers, setProviders] = useState<(ProviderSetting & { models: ProviderModel[] })[]>([]);
  const { getProviders } = useProviderStore();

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

  return (
    <div>
      <div className={styles.header}>
        <div className={styles.headerTitle}>
          <Title level={2}>
            <RobotOutlined /> AI Models
          </Title>
          <Text type="secondary" className={styles.headerDescription}>
            Configure and manage your AI models
          </Text>
        </div>
      </div>

      <Card className={styles.section} bordered={false}>
        <ProviderCardList />
      </Card>
    </div>
  );
} 