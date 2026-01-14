import { useState, useEffect } from 'react';
import { Card, Typography, Space, Form, Button, App } from 'antd';
import { AudioOutlined } from '@ant-design/icons';
import { loadSettings, saveSettings } from '@/services/settingsService';
import styles from './Settings.module.css';
import { Settings } from '@/types/settings';
import ProviderModelSelect from '@/pages/chat/components/ProviderModelSelect';
import { ModelType } from '@prisma/client';

const { Title, Text } = Typography;

type SpeechSettingsForm = Pick<Settings, 'speechModelId' | 'transcriptionModelId'>;

interface ActionResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export default function SpeechSettings() {
  const { message } = App.useApp();
  const [form] = Form.useForm<SpeechSettingsForm>();
  const [loading, setLoading] = useState(true);
  const [speechModelId, setSpeechModelId] = useState<string>('');
  const [transcriptionModelId, setTranscriptionModelId] = useState<string>('');

  useEffect(() => {
    const loadData = async () => {
      try {
        const result = await loadSettings() as ActionResponse<Settings>;
        if (result.success && result.data) {
          const formData = {
            speechModelId: result.data.speechModelId,
            transcriptionModelId: result.data.transcriptionModelId,
          };
          form.setFieldsValue(formData);
          setSpeechModelId(formData.speechModelId || '');
          setTranscriptionModelId(formData.transcriptionModelId || '');
        }
      } catch (error) {
        message.error('Failed to load settings');
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [form, message]);

  const handleSubmit = async (values: SpeechSettingsForm) => {
    setLoading(true);
    try {
      const result = await saveSettings(values) as ActionResponse<void>;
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

  const handleSpeechModelChange = (modelId: string) => {
    setSpeechModelId(modelId);
    form.setFieldValue('speechModelId', modelId);
  };

  const handleTranscriptionModelChange = (modelId: string) => {
    setTranscriptionModelId(modelId);
    form.setFieldValue('transcriptionModelId', modelId);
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
            name="speechModelId"
            label="Speech Model"
            rules={[{ required: true }]}
            extra="Model used for speech recognition"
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
            label="Transcription Model"
            rules={[{ required: true }]}
            extra="Model used for text transcription"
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