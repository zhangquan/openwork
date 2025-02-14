'use client';

import { Typography, Button, Space, App } from 'antd';
import styles from '../styles/InitializationFlow.module.css';
import ProviderCardList from './ProviderCardList';
import { hasOneProviderConfigured } from '@/app/actions/provider';
const { Title } = Typography;

interface ProviderStepProps {
  onComplete: () => void;
  onBack: () => void;
}

export default function ProviderStep({ onComplete, onBack }: ProviderStepProps) {
  const {message} = App.useApp()
  const onDoComplete = async () => {
    const result = await hasOneProviderConfigured();
    if (result.success) {
      onComplete();
    } else {
      message.error('No provider configured');
    }
  }
  return (
    <div className={styles.ollamaStep}>
      <Title level={3} style={{ marginBottom: 24 }}>AI Model Configuration</Title>
      <Space direction="vertical" style={{ width: '100%' }} size="large">
        <ProviderCardList  />
      </Space>

      <div className={styles.stepActions}>
        <Button 
          size="large"
          onClick={onBack}
          className={styles.customButton}
        >
          Back
        </Button>
        <Button 
          type="primary"
          size="large"
          onClick={onDoComplete}
          className={styles.customButton}
        >
          Next
        </Button>
      </div>
    </div>
  );
} 