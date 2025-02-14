'use client';

import { useState, useEffect } from 'react';
import { Card, Typography, Space, Button, App } from 'antd';
import { RobotOutlined } from '@ant-design/icons';
import { getProviderSettings } from '../../actions/provider';
import { ProviderSetting, ProviderModel } from '@prisma/client';
import ProviderCardList from '../../initialize/components/ProviderCardList';
import styles from './Settings.module.css';

const { Title, Text } = Typography;

export default function ModelsSettings() {
  const { message } = App.useApp();
  const [loading, setLoading] = useState(true);
  const [providers, setProviders] = useState<(ProviderSetting & { models: ProviderModel[] })[]>([]);

  useEffect(() => {
    const loadProviders = async () => {
      try {
        const result = await getProviderSettings();
        if (result.success) {
          setProviders(result.data);
        }
      } catch (error) {
        message.error('Failed to load provider configurations');
      } finally {
        setLoading(false);
      }
    };
    loadProviders();
  }, []);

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