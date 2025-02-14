'use client';

import { useState, useEffect } from 'react';
import { Form, Input, Typography, Space, Tooltip, Button, message } from 'antd';
import { QuestionCircleOutlined } from '@ant-design/icons';
import { loadOrCreateInitializationSetting } from '@/app/actions/initialization';
import ProviderSelect from '@/app/components/ProviderSelect';
import ModelSelect from '@/app/components/ModelSelect';
import styles from '../styles/InitializationFlow.module.css';
import { useRouter } from 'next/navigation';
import { LLMProviderEnum } from '@/config/llm-config';
import { getProviderSettings, ProviderSettingResponse } from '@/app/actions/provider';
import { ProviderSetting, Settings, ProviderModel } from '@prisma/client';
import { saveSettings } from '@/app/actions/settings';

const { Text, Title } = Typography;

interface RagSettingsStepProps {
  onComplete: () => void;
  onBack: () => void;
}

interface RagSettings {
  embeddingProvider?: LLMProviderEnum;
  embeddingModel?: string;
  chunkSize?: number;
  overlap?: number;
  radius?: number;
}

export default function RagSettingsStep({ onComplete, onBack }: RagSettingsStepProps) {
  const router = useRouter();
  const [form] = Form.useForm<RagSettings>();
  const [loading, setLoading] = useState(false);
  const [providers, setProviders] = useState<(ProviderSetting & { models: ProviderModel[] })[]>([]);
  const [selectedProviderSetting, setSelectedProviderSetting] = useState<(ProviderSetting & { models: ProviderModel[] }) | null>(null);

  useEffect(() => {
    const loadInitialData = async () => {
      try {
        // Load provider settings
        const providerResult = await getProviderSettings();
        if (providerResult.success) {
          const providersWithModels = providerResult.data;
          setProviders(providersWithModels);

          // Load initialization settings
          const initResult = await loadOrCreateInitializationSetting();
          if (initResult.success && initResult.data) {
            const data = initResult.data.settings as Settings;
            const selectedProvider = providersWithModels.find(p => p.id === data.embeddingProviderId);
            
            if (selectedProvider) {
              setSelectedProviderSetting(selectedProvider);
              // Transform the data to match RagSettings type
              const formData: RagSettings = {
                embeddingProvider: selectedProvider.provider as LLMProviderEnum,
                embeddingModel: data.embeddingModelId ? 
                  selectedProvider.models.find(m => m.id === data.embeddingModelId)?.name : 
                  undefined,
                chunkSize: data.chunkSize,
                overlap: data.overlap,
                radius: data.radius,
              };
              form.setFieldsValue(formData);
            }
          }
        }
      } catch (error) {
        console.error('Failed to load initial data:', error);
        message.error('Failed to load settings');
      }
    };
    loadInitialData();
  }, [form]);

  const handleSubmit = async (values: RagSettings) => {
    setLoading(true);
    try {
      const selectedProvider = providers.find(p => p.provider === values.embeddingProvider);
      const selectedModel = selectedProvider?.models.find(m => m.name === values.embeddingModel);

      const result = await saveSettings({
        initialized: false,
        vectorDb: 'chroma',
        ragType: 'naiverag',
        speechModel: 'whisper',
        transcriptionModel: 'whisper',
        chunkSize: values.chunkSize || 1000,
        overlap: values.overlap || 200,
        radius: values.radius || 0.6,
        embeddingModelId: selectedModel?.id,
        embeddingProviderId: selectedProvider?.id
      });

      if (result.success) {
        onComplete();
      } else {
        message.error(result.error || 'Failed to save RAG settings');
      }
    } catch (error) {
      console.error('Failed to save RAG settings:', error);
      message.error('Failed to save RAG settings');
    } finally {
      setLoading(false);
    }
  };

  const handleProviderChange = (provider: ProviderSetting & { models: ProviderModel[] }) => {
    setSelectedProviderSetting(provider);
    form.setFieldsValue({
      embeddingProvider: provider.provider as LLMProviderEnum
    });
  };

  const handleModelChange = (model: ProviderModel) => {
    form.setFieldsValue({
      embeddingModel: model.name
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
          name="embeddingProvider"
          label={
            <Space>
              <Text strong>Embedding Provider</Text>
              <Tooltip title="The provider for text embeddings and semantic search">
                <QuestionCircleOutlined style={{ color: 'var(--ant-primary-color)' }} />
              </Tooltip>
            </Space>
          }
          rules={[{ required: true, message: 'Please select an embedding provider' }]}
        >
          <ProviderSelect
            value={selectedProviderSetting?.provider as LLMProviderEnum}
            onChange={handleProviderChange}
            disabled={loading}
          />
        </Form.Item>

        <Form.Item
          name="embeddingModel"
          label={
            <Space>
              <Text strong>Embedding Model</Text>
              <Tooltip title="This model will be used for text embeddings and semantic search">
                <QuestionCircleOutlined style={{ color: 'var(--ant-primary-color)' }} />
              </Tooltip>
            </Space>
          }
          rules={[{ required: true, message: 'Please select an embedding model' }]}
        >
          <ModelSelect
            onChange={handleModelChange}
            provider={selectedProviderSetting}
            type="embedding"
            disabled={!selectedProviderSetting}
          />
        </Form.Item>

        <Form.Item
          name="chunkSize"
          label={
            <Space>
              <Text strong>Chunk Size</Text>
              <Tooltip title="The size of text chunks for processing">
                <QuestionCircleOutlined style={{ color: 'var(--ant-primary-color)' }} />
              </Tooltip>
            </Space>
          }
          rules={[{ required: true, message: 'Please enter chunk size' }]}
        >
          <Input
            type="number"
            min={100}
            max={8000}
            className={styles.customInput}
          />
        </Form.Item>

        <Form.Item
          name="overlap"
          label={
            <Space>
              <Text strong>Chunk Overlap</Text>
              <Tooltip title="The overlap between consecutive chunks">
                <QuestionCircleOutlined style={{ color: 'var(--ant-primary-color)' }} />
              </Tooltip>
            </Space>
          }
          rules={[{ required: true, message: 'Please enter chunk overlap' }]}
        >
          <Input
            type="number"
            min={0}
            max={1000}
            className={styles.customInput}
          />
        </Form.Item>

        <Form.Item
          name="radius"
          label={
            <Space>
              <Text strong>Search Radius</Text>
              <Tooltip title="The radius for semantic search (0.0 to 1.0)">
                <QuestionCircleOutlined style={{ color: 'var(--ant-primary-color)' }} />
              </Tooltip>
            </Space>
          }
          rules={[{ required: true, message: 'Please enter search radius' }]}
        >
          <Input
            type="number"
            min={0}
            max={1}
            step={0.1}
            className={styles.customInput}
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