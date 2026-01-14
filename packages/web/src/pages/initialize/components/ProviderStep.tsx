'use client';

import { Typography, Button, Space, App } from 'antd';
import styles from '../styles/InitializationFlow.module.css';
import ProviderCardList from '../../settings/providers/ProviderCardList';
import { useProviderStep } from '@/hooks';
const { Title } = Typography;


interface ProviderStepProps {
  onComplete: () => void;
  onBack: () => void;
}

export default function ProviderStep({ onComplete, onBack }: ProviderStepProps) {
  const { message } = App.useApp();
  const { checkProviderConfiguration, loading } = useProviderStep();

  const onDoComplete = async () => {
    const result = await checkProviderConfiguration();
    if (result.success) {
      onComplete();
    } else {
      message.error(result.error || 'No provider configured');
    }
  }
  
  return (
    <div className={styles.ollamaStep}>
      <Title level={3} style={{ marginBottom: 24 }}>AI Model Configuration</Title>
      <Space direction="vertical" style={{ width: '100%' }} size="large">
        <ProviderCardList />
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
          loading={loading}
        >
          Next
        </Button>
      </div>
    </div>
  );
} 