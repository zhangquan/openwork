'use client';

import { useState, useEffect } from 'react';
import { Card, Typography, Space, Form, Input, Button, App } from 'antd';
import { ScissorOutlined } from '@ant-design/icons';
import { loadSettings, saveSettings } from '../../actions/settings';
import styles from './Settings.module.css';

const { Title, Text } = Typography;

export default function TextSplittingSettings() {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const result = await loadSettings();
        if (result.success && result.data) {
          form.setFieldsValue({
            chunkSize: result.data.chunkSize,
            overlap: result.data.overlap,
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
            <ScissorOutlined /> Text Splitting
          </Title>
          <Text type="secondary" className={styles.headerDescription}>
            Configure text splitting parameters for document processing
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
            name="chunkSize"
            label="Chunk Size"
            rules={[{ required: true }]}
            extra="Number of characters in each text segment"
          >
            <Input
              type="number"
              prefix={<ScissorOutlined />}
            />
          </Form.Item>

          <Form.Item
            name="overlap"
            label="Overlap Size"
            rules={[{ required: true }]}
            extra="Number of overlapping characters between chunks"
          >
            <Input
              type="number"
              prefix={<ScissorOutlined />}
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