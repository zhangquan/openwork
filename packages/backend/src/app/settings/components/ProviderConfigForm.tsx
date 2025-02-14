'use client';

import { useState, useEffect } from 'react';
import { Form, Input, Select, Button, Space, Typography } from 'antd';
import { LLMProviderEnum, getProviderBaseUrl, ProviderConfig } from '@/config/llm-config';
import { ProviderSetting } from '@prisma/client';
const { Text } = Typography;

interface ProviderConfigFormProps {
  onCancel: () => void;
  onSave: (values: ProviderSetting) => Promise<void>;
  initProvider?: ProviderSetting;
  availableProviders: ProviderSetting[];
  loading?: boolean;
}

export default function ProviderConfigForm({
  onCancel,
  onSave,
  initProvider,
  availableProviders,
  loading = false
}: ProviderConfigFormProps) {
  const [form] = Form.useForm();
  const [selectedProvider, setSelectedProvider] = useState<ProviderSetting | undefined>(
    initProvider
  );

  // Add isLocalProvider check
  const isLocalProvider = selectedProvider?.provider === LLMProviderEnum.OLLAMA;

  // Update API endpoint when provider changes
  useEffect(() => {
    if (selectedProvider) {
      form.setFieldValue('apiEndpoint', selectedProvider.apiEndpoint);
    }
  }, [selectedProvider, form]);

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      // Always set isEnabled to true
      await onSave({ ...values, isEnabled: true });
      form.resetFields();
    } catch (error) {
      console.error('Validation failed:', error);
    }
  };

  const handleProviderChange = (value: number) => {
    const provider = availableProviders.find(p => p.id === value);
    setSelectedProvider(provider); 
    if (provider) {
      form.setFieldValue('apiEndpoint', provider.apiEndpoint);
    }
  };

  const providers = availableProviders || [];
  const getBaseUrl = (provider: ProviderSetting) => {
    return provider.apiEndpoint;
  };

  const initialValues = initProvider ? {
    id: initProvider.id,
    apiEndpoint: initProvider.apiEndpoint,
    apiKey: initProvider.apiKey,
  } : undefined;

  return (
    <div>
      <Form
        form={form}
        layout="vertical"
        initialValues={initialValues || {}}
        onFinish={handleSubmit}
      >
        <Form.Item
          name="id"
          label="Provider"
          rules={[{ required: true, message: 'Please select a provider' }]}
        >
          <Select 
            placeholder="Select a provider"
            onChange={handleProviderChange}
            disabled={Boolean(initProvider)}
            loading={loading}
          >
            {providers.map(provider => (
              <Select.Option key={provider.provider} value={provider.id}>
                {provider.provider}
              </Select.Option>
            ))}
          </Select>
        </Form.Item>

        <Form.Item
          name="apiEndpoint"
          label={
            <Space>
              <span>API Endpoint</span>
              {selectedProvider && (
                <Text type="secondary" style={{ fontSize: '12px' }}>
                  (Default: {getBaseUrl(selectedProvider)})
                </Text>
              )}
            </Space>
          }
          rules={[{ type: 'url', message: 'Please enter a valid URL' }]}
        >
          <Input placeholder="Enter custom API endpoint (optional)" />
        </Form.Item>

        {!isLocalProvider && (
          <Form.Item
            name="apiKey"
            label="API Key"
            rules={[{ required: true, message: 'Please enter your API key' }]}
          >
            <Input.Password placeholder="Enter your API key" />
          </Form.Item>
        )}

        <Form.Item>
          <Space>
            <Button onClick={onCancel}>Cancel</Button>
            <Button type="primary" htmlType="submit" loading={loading}>
              Save
            </Button>
          </Space>
        </Form.Item>
      </Form>
    </div>
  );
} 