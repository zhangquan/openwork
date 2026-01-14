import { useState, useEffect } from 'react';
import { Form, Typography, Space, Tooltip, Button, App } from 'antd';
import { QuestionCircleOutlined } from '@ant-design/icons';
import { LLMProviderEnum } from '@/config/llm-config';
import { defaultSettings } from '@/lib/settings';
import { ProviderSetting, Settings, ProviderModel, ModelType } from '@prisma/client';
import ProviderModelSelect from '@/pages/chat/components/ProviderModelSelect';
import styles from './page.module.css';
const { Text, Title } = Typography;

interface SpeechSettings {
  speechModelId?: string;
  transcriptionModelId?: string;
}

// Mock function for getting provider settings
const getProviderSettings = async () => {
  // In a real implementation, this would fetch from an API
  return {
    success: true,
    data: [
      {
        id: "1",
        provider: LLMProviderEnum.OPENAI as string,
        apiEndpoint: 'https://api.openai.com/v1',
        apiKey: '',
        isEnabled: true,
        isLocal: false,
        isDefault: true,
        isInstalled: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        models: [
          {
            id: "1",
            name: 'gpt-4o',
            type: ModelType.llm,
            providerId: "1",
            createdAt: new Date(),
            updatedAt: new Date(),
          }
        ]
      },
      {
        id: "2",
        provider: LLMProviderEnum.OLLAMA as string,
        apiEndpoint: 'http://localhost:11434',
        apiKey: '',
        isEnabled: true,
        isLocal: true,
        isDefault: false,
        isInstalled: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        models: [
          {
            id: "2",
            name: 'llama3.2:3b',
            type: ModelType.llm,
            providerId: "2",
            createdAt: new Date(),
            updatedAt: new Date(),
          }
        ]
      }
    ]
  };
};

// Mock function for saving settings
const saveSettings = async (settings: Partial<Settings>) => {
  // In a real implementation, this would save to an API
  console.log('Saving settings:', settings);
  return {
    success: true,
    data: {
      ...defaultSettings,
      ...settings,
      updatedAt: new Date()
    },
    error: null
  };
};

export default function SpeechSettings() {
  const { message } = App.useApp();
  const [form] = Form.useForm<SpeechSettings>();
  const [loading, setLoading] = useState(false);
  const [speechModelId, setSpeechModelId] = useState<string>('');
  const [transcriptionModelId, setTranscriptionModelId] = useState<string>('');

  useEffect(() => {
    const loadInitialData = async () => {
      try {
        // In a real implementation, you would load existing settings here
        // For now, we'll just initialize with empty values
        const initialValues = {
          speechModelId: '',
          transcriptionModelId: ''
        };
        form.setFieldsValue(initialValues);
        setSpeechModelId(initialValues.speechModelId);
        setTranscriptionModelId(initialValues.transcriptionModelId);
      } catch (error) {
        console.error('Failed to load initial data:', error);
        message.error('Failed to load settings');
      }
    };
    loadInitialData();
  }, [form, message]);

  const handleSubmit = async (values: SpeechSettings) => {
    setLoading(true);
    try {
      const result = await saveSettings({
        speechModelId: values.speechModelId,
        transcriptionModelId: values.transcriptionModelId,
      });

      if (result.success) {
        message.success('Speech settings saved successfully');
      } else {
        message.error(result.error || 'Failed to save speech settings');
      }
    } catch (error) {
      console.error('Failed to save speech settings:', error);
      message.error('Failed to save speech settings');
    } finally {
      setLoading(false);
    }
  };

  const handleSpeechModelChange = (modelId: string) => {
    setSpeechModelId(modelId);
    form.setFieldValue('speechModelId', modelId);
  };

  const handleTranscriptionModelChange = (modelId: string) => {
    setTranscriptionModelId(modelId);
    form.setFieldValue('transcriptionModelId', modelId);
  };

  return (
    <div className={styles.settingsContainer}>
      <Title level={3}>Speech Settings</Title>

      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
        className={styles.form}
      >
        <Form.Item
          name="speechModelId"
          label={
            <Space>
              <Text strong>Speech Model</Text>
              <Tooltip title="The model used for text-to-speech conversion">
                <QuestionCircleOutlined />
              </Tooltip>
            </Space>
          }
          rules={[{ required: true, message: 'Please select a speech model' }]}
        >
          {/* Using llm type as there's no specific speech type in ModelType enum */}
          <div className={styles.borderedSelect}>
            <ProviderModelSelect
              provideModelId={speechModelId}
              onModelChange={handleSpeechModelChange}
              disabled={loading}
              type={ModelType.llm}
            />
          </div>
        </Form.Item>

        <Form.Item
          name="transcriptionModelId"
          label={
            <Space>
              <Text strong>Transcription Model</Text>
              <Tooltip title="The model used for speech-to-text conversion">
                <QuestionCircleOutlined />
              </Tooltip>
            </Space>
          }
          rules={[{ required: true, message: 'Please select a transcription model' }]}
        >
          {/* Using llm type as there's no specific transcription type in ModelType enum */}
          <div className={styles.borderedSelect}>
            <ProviderModelSelect
              provideModelId={transcriptionModelId}
              onModelChange={handleTranscriptionModelChange}
              disabled={loading}
              type={ModelType.llm}
            />
          </div>
        </Form.Item>

        <Form.Item>
          <Button
            type="primary"
            size="large"
            htmlType="submit"
            loading={loading}
            className={styles.submitButton}
          >
            Save Settings
          </Button>
        </Form.Item>
      </Form>
    </div>
  );
} 