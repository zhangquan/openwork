'use client';

import { useState, useEffect } from 'react';
import { Form, Input, Typography, Space, Tooltip, Button, App } from 'antd';
import { QuestionCircleOutlined } from '@ant-design/icons';
import ProviderModelSelect from '@/pages/chat/components/ProviderModelSelect';
import styles from './RagSettings.module.css';
import { useNavigate } from 'react-router-dom';
import { LLMProviderEnum } from '@/config/llm-config';
import { ProviderModel } from '@prisma/client';
import { useSettingsStore } from '@/store/settings';
import { useProviderStore, ProviderWithModels } from '@/store/provider';

const { Text, Title } = Typography;

interface RagSettingsStepProps {
  onComplete?: () => void;
  onBack?: () => void;
  hideBackButton?: boolean;
  submitButtonText?: string;
  showChunkSettings?: boolean;
}

interface RagSettings {
  embeddingProviderModel?: string;
  chunkSize?: number;
  overlap?: number;
  radius?: number;
}

export default function RagSettingsStep({ onComplete, onBack, hideBackButton, submitButtonText, showChunkSettings = false }: RagSettingsStepProps) {
  const navigate = useNavigate();
  const { message } = App.useApp()
  const [form] = Form.useForm<RagSettings>();
  const { settings, loading, saveSettings } = useSettingsStore();
  
  useEffect(() => {
    // Set form values from existing settings or defaults
    form.setFieldsValue({
      embeddingProviderModel: settings?.embeddingModelId || '',
      chunkSize: settings?.chunkSize || 1000,
      overlap: settings?.overlap || 200,
      radius: settings?.radius || 0.8,
    });
  }, [form, settings]);

  const handleSubmit = async (values: RagSettings) => {
    try {
      // Save RAG settings
      const result = await saveSettings({
        embeddingModelId: values.embeddingProviderModel,
        chunkSize: values.chunkSize,
        overlap: values.overlap,
        radius: values.radius
      });
      
      if (result.success) {
        message.success('RAG settings saved successfully');
        if (onComplete) {
          onComplete();
        }
      } else {
        message.error(result.error || 'Failed to save RAG settings');
      }
    } catch (error) {
      console.error('Failed to save settings:', error);
      message.error('Failed to save settings');
    }
  };

  const handleModelChange = (providerModelId: string) => {
    form.setFieldsValue({
      embeddingProviderModel: providerModelId
    });
  };

  return (
    <div className={styles.ragSettingsStep}>
      <Title level={3} style={{ marginBottom: 24 }}>Configure RAG Settings</Title>

      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
        className={styles.form}
      >
        <Form.Item
          name="embeddingProviderModel"
          label={
            <Space>
              <Text strong>Embedding Provider & Model</Text>
              <Tooltip title="The provider and model for text embeddings and semantic search">
                <QuestionCircleOutlined style={{ color: 'var(--ant-primary-color)' }} />
              </Tooltip>
            </Space>
          }
          rules={[{ required: true, message: 'Please select an embedding provider and model' }]}
        >
          <div style={{ position: 'relative' }}>
            <ProviderModelSelect
              provideModelId={form.getFieldValue('embeddingProviderModel')}
              onModelChange={handleModelChange}
              disabled={loading}
              type="embedding"
            />
            {/* Add a border overlay that doesn't interfere with the component's functionality */}
            <div 
              style={{ 
                position: 'absolute', 
                top: 0, 
                left: 0, 
                right: 0, 
                bottom: 0, 
                pointerEvents: 'none', 
                border: '1px solid #d9d9d9', 
                borderRadius: '6px',
                zIndex: 1
              }} 
            />
          </div>
        </Form.Item>

        {showChunkSettings && (
          <>
          <Form.Item
              name="chunkSize"
          label={
            <Space>
              <Text strong>Chunk Size</Text>
              <Tooltip title="The size of text chunks for processing (100-8000)">
                <QuestionCircleOutlined style={{ color: 'var(--ant-primary-color)' }} />
              </Tooltip>
            </Space>
          }
          rules={[
            { required: true, message: 'Please enter chunk size' },
            { 
              validator: (_, value) => {
                const numValue = Number(value);
                if (isNaN(numValue) || numValue < 100 || numValue > 8000) {
                  return Promise.reject('Chunk size must be between 100 and 8000');
                }
                return Promise.resolve();
              }
            }
          ]}
          getValueFromEvent={(e) => {
            const val = parseInt(e.target.value, 10);
            return isNaN(val) ? undefined : val;
          }}
        >
          <Input
            type="number"
            min={100}
            max={8000}
            placeholder="Default: 1000"
            className={styles.customInput}
          />
        </Form.Item>

        <Form.Item
          name="overlap"
          label={
            <Space>
              <Text strong>Chunk Overlap</Text>
              <Tooltip title="The overlap between consecutive chunks (0-1000)">
                <QuestionCircleOutlined style={{ color: 'var(--ant-primary-color)' }} />
              </Tooltip>
            </Space>
          }
          rules={[
            { required: true, message: 'Please enter chunk overlap' },
            { 
              validator: (_, value) => {
                const numValue = Number(value);
                if (isNaN(numValue) || numValue < 0 || numValue > 1000) {
                  return Promise.reject('Overlap must be between 0 and 1000');
                }
                return Promise.resolve();
              }
            }
          ]}
          getValueFromEvent={(e) => {
            const val = parseInt(e.target.value, 10);
            return isNaN(val) ? undefined : val;
          }}
        >
          <Input
            type="number"
            min={0}
            max={1000}
            placeholder="Default: 200"
            className={styles.customInput}
          />
        </Form.Item>

        <Form.Item
          name="radius"
          label={
            <Space>
              <Text strong>Search Radius</Text>
              <Tooltip title="The radius for vector search (0.1-2.0)">
                <QuestionCircleOutlined style={{ color: 'var(--ant-primary-color)' }} />
              </Tooltip>
            </Space>
          }
          rules={[
            { required: true, message: 'Please enter search radius' },
            { 
              validator: (_, value) => {
                const numValue = Number(value);
                if (isNaN(numValue) || numValue < 0.1 || numValue > 2.0) {
                  return Promise.reject('Radius must be between 0.1 and 2.0');
                }
                return Promise.resolve();
              }
            }
          ]}
          getValueFromEvent={(e) => {
            const val = parseFloat(e.target.value);
            return isNaN(val) ? undefined : val;
          }}
        >
          <Input
            type="number"
            step={0.1}
            min={0.1}
            max={2.0}
            placeholder="Default: 0.8"
            className={styles.customInput}
          />
        </Form.Item>
          </>
        )}

        <div className={styles.stepActions}>
          {!hideBackButton && (
            <Button 
              size="large"
              onClick={onBack}
              className={styles.customButton}
            >
              Back
            </Button>
          )}
          <Button 
            type="primary"
            size="large"
            htmlType="submit"
            loading={loading}
            className={styles.customButton}
          >
            {submitButtonText || 'Save Settings'}
          </Button>
        </div>
      </Form>
    </div>
  );
} 