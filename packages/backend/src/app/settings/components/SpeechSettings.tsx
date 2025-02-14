'use client';

import { useState, useEffect } from 'react';
import { Card, Typography, Space, Form, Select, Button, App } from 'antd';
import { AudioOutlined } from '@ant-design/icons';
import { loadSettings, saveSettings } from '../../actions/settings';
import styles from './Settings.module.css';

const { Title, Text } = Typography;

export default function SpeechSettings() {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const result = await loadSettings();
        if (result) {
          form.setFieldsValue({
            speechModel: result.speechModel,
            transcriptionModel: result.transcriptionModel,
          });
        }
      } catch (error) {
        message.error('Failed to load settings');
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [form]);

  const handleSubmit = async (values: any) => {
    setLoading(true);
    try {
      const result = await saveSettings(values);
      if (result.success) {
        message.success('Settings saved successfully');
      } else {
        throw new Error(result.error);
      }
    } catch (error) {
      message.error('Failed to save settings');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className={styles.header}>
        <div className={styles.headerTitle}>
          <Title level={2}>
            <AudioOutlined /> Speech & Voice
          </Title>
          <Text type="secondary" className={styles.headerDescription}>
            Configure speech recognition and synthesis settings
          </Text>
        </div>
      </div>

      <Card className={styles.section} bordered={false}>
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
        >
          <Form.Item
            name="speechModel"
            label="Speech Model"
            rules={[{ required: true }]}
            extra="Model used for speech recognition"
          >
            <Select
              options={[
                { label: 'Whisper', value: 'whisper' },
              ]}
              disabled={true}
            />
          </Form.Item>

          <Form.Item
            name="transcriptionModel"
            label="Transcription Model"
            rules={[{ required: true }]}
            extra="Model used for text transcription"
          >
            <Select
              options={[
                { label: 'Whisper', value: 'whisper' },
              ]}
              disabled={true}
            />
          </Form.Item>

          <div className={styles.actions}>
            <Button
              type="primary"
              htmlType="submit"
              loading={loading}
              size="large"
            >
              Save Settings
            </Button>
          </div>
        </Form>
      </Card>
    </div>
  );
} 