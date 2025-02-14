'use client';

import { useState, useEffect } from 'react';
import { Card, Typography, Space, Form, Select, Input, Button, App } from 'antd';
import { DatabaseOutlined, QuestionCircleOutlined } from '@ant-design/icons';
import { loadSettings, saveSettings } from '../../actions/settings';
import styles from './Settings.module.css';

const { Title, Text } = Typography;

export default function VectorDbSettings() {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const result = await loadSettings();
        if (result.success && result.data) {
          form.setFieldsValue({
            vectorDb: result.data.vectorDb,
            ragType: result.data.ragType,
            radius: result.data.radius,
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
            <DatabaseOutlined /> Vector Database
          </Title>
          <Text type="secondary" className={styles.headerDescription}>
            Configure vector database and RAG settings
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
            name="vectorDb"
            label="Vector Database"
            rules={[{ required: true }]}
            extra="Database engine for storing and retrieving vectors"
          >
            <Select
              options={[
                { label: 'Chroma', value: 'chroma' },
              ]}
              disabled={true}
            />
          </Form.Item>

          <Form.Item
            name="ragType"
            label={<Space><DatabaseOutlined /> RAG Type</Space>}
            rules={[{ required: true }]}
            tooltip="Choose between traditional vector similarity search (Naive RAG) or advanced graph-based retrieval (Graph RAG)"
            extra={
              <div className={styles.ragTypeDescription}>
                <Text type="secondary">
                  Select the RAG implementation strategy:
                  <ul>
                    <li><Text strong>Naive RAG:</Text> Traditional approach using direct vector similarity search. Best for simple Q&A and smaller document sets.</li>
                    <li><Text strong>Graph RAG:</Text> Advanced approach that considers document relationships and context. Better for complex queries and large document sets.</li>
                  </ul>
                </Text>
              </div>
            }
          >
            <Select
              options={[
                {
                  label: <Space direction="vertical" size={0}>
                    <Text>Naive RAG</Text>
                    <Text type="secondary" style={{ fontSize: '12px' }}>Simple and efficient vector similarity search</Text>
                  </Space>,
                  value: 'naiverag'
                },
                {
                  label: <Space direction="vertical" size={0}>
                    <Text>Graph RAG</Text>
                    <Text type="secondary" style={{ fontSize: '12px' }}>Advanced graph-based document relationships</Text>
                  </Space>,
                  value: 'graphrag'
                },
              ]}
              defaultValue="naiverag"
            />
          </Form.Item>

          <Form.Item
            name="radius"
            label={<Space><QuestionCircleOutlined /> RAG Match Radius</Space>}
            rules={[
              { required: true },
              { type: 'number', min: -1, max: 1, message: 'Value must be between -1 and 1' }
            ]}
            tooltip="Controls the similarity threshold for RAG matches (range: -1 to 1). Higher values mean stricter matching."
            extra="Adjust the similarity threshold for document retrieval"
          >
            <Input
              type="number"
              step="0.1"
              prefix={<QuestionCircleOutlined />}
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