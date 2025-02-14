'use client';

import { useState } from 'react';
import { Form, Select, Typography, Button, message } from 'antd';
import { loadOrCreateInitializationSetting } from '@/app/actions/initialization';
import { PreferencesStepData } from '../types';
import styles from '../styles/InitializationFlow.module.css';

const { Text, Title } = Typography;

interface PreferencesStepProps {
  onComplete: (data: PreferencesStepData) => void;
  onBack: () => void;
  initialData?: {
    theme?: 'light' | 'dark';
  };
}

export default function PreferencesStep({ onComplete, onBack, initialData }: PreferencesStepProps) {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (values: PreferencesStepData) => {
    setLoading(true);
    try {
      const result = await loadOrCreateInitializationSetting('preferences', { preferences: values });
      if (result.success) {
        message.success('Preferences saved successfully');
        onComplete(values);
      } else {
        message.error(result.error || 'Failed to save preferences');
      }
    } catch (error) {
      console.error('Failed to save preferences:', error);
      message.error('Failed to save preferences');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.preferencesStep}>
      <Title level={3} style={{ marginBottom: 24 }}>Customize Your Experience</Title>

      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
        initialValues={{
          theme: initialData?.theme || 'light'
        }}
      >
        <Form.Item
          name="theme"
          label={<Text strong>Theme</Text>}
          rules={[{ required: true, message: 'Please select your preferred theme' }]}
        >
          <Select
            size="large"
            placeholder="Select your preferred theme"
            options={[
              { label: 'Light', value: 'light' },
              { label: 'Dark', value: 'dark' },
            ]}
            className={styles.customSelect}
          />
        </Form.Item>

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
            htmlType="submit"
            loading={loading}
            className={styles.customButton}
          >
            Next
          </Button>
        </div>
      </Form>
    </div>
  );
} 