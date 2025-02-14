'use client';

import { useState, useEffect } from 'react';
import { Typography, Button, message, Alert } from 'antd';
import { CheckOutlined, RocketOutlined, WarningOutlined } from '@ant-design/icons';
import { saveInitialSettings, loadOrCreateInitializationSetting, checkInitializationSteps, completeInitialization } from '@/app/actions/initialization';
import { LLMProviderEnum } from '@/config/llm-config';
import styles from '../styles/InitializationFlow.module.css';

const { Title, Paragraph } = Typography;

interface Settings {
  theme?: 'light' | 'dark';
  aiProvider?: LLMProviderEnum;
  defaultModel?: string;
  embeddingModelId?: number;
  embeddingProviderId?: number;
  chunkSize?: number;
  overlap?: number;
}

interface ProviderSettings {
  aiProvider?: LLMProviderEnum;
  defaultModel?: string;
}

interface RagSettings {
  embeddingModelId?: number;
  embeddingProviderId?: number;
  chunkSize?: number;
  overlap?: number;
}

interface PreferenceSettings {
  theme?: 'light' | 'dark';
}

interface CompleteStepProps {
  onComplete: () => void;
}

export default function CompleteStep({ onComplete }: CompleteStepProps) {
  const [loading, setLoading] = useState(false);
  const [settings, setSettings] = useState<Settings>({});
  const [missingFields, setMissingFields] = useState<string[]>([]);

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const initializationStatus = await checkInitializationSteps();

        const missing: string[] = [];
        let newSettings: Settings = {};

        if (initializationStatus.success && initializationStatus.data) {
          const status = initializationStatus.data;

          // 1. Check profile settings
          if (!status.profileCompleted) {
            missing.push('User profile');
            if (status.missingFields.includes('username')) {
              missing.push('Username');
            }
            if (status.missingFields.includes('displayName')) {
              missing.push('Display name');
            }
          }

          // 2. Check provider settings
          if (!status.providerCompleted) {
            missing.push('Provider configuration');
            if (status.missingFields.includes('embedding provider')) {
              missing.push('Embedding provider');
            }
            if (status.missingFields.includes('embedding model')) {
              missing.push('Embedding model');
            }
          }

          // 3. Check RAG settings
          if (!status.ragCompleted) {
            missing.push('RAG settings');
            if (status.missingFields.includes('vectorDb')) {
              missing.push('Vector database');
            }
            if (status.missingFields.includes('chunkSize')) {
              missing.push('Chunk size');
            }
            if (status.missingFields.includes('overlap')) {
              missing.push('Chunk overlap');
            }
            if (status.missingFields.includes('radius')) {
              missing.push('Search radius');
            }
            if (status.missingFields.includes('ragType')) {
              missing.push('RAG type');
            }
          }

          // 4. Check preferences settings
          if (!status.preferencesCompleted) {
            missing.push('User preferences');
            if (status.missingFields.includes('theme')) {
              missing.push('Theme preference');
            }
          } else {
            // Theme is set if preferences are completed
            newSettings.theme = 'light'; // Default theme from preferences
          }
        } else {
          missing.push('Initialization status check failed');
        }

        setSettings(newSettings);
        setMissingFields(missing);
      } catch (error) {
        console.error('Failed to load settings:', error);
        message.error('Failed to load settings');
      }
    };

    loadSettings();
  }, []);

  const handleSubmit = async () => {
    if (missingFields.length > 0) {
      message.error('Please complete all required settings before proceeding');
      return;
    }

    setLoading(true);
    try {
      const settingsResult = await completeInitialization();

      if (!settingsResult.success) {
        throw new Error(settingsResult.error);
      }

      message.success('Initialization completed successfully!');
      onComplete();
    } catch (error) {
      console.error('Initialization failed:', error);
      message.error('Failed to complete initialization');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.completeStep}>
      <div className={styles.successIcon}>
        {missingFields.length > 0 ? (
          <WarningOutlined style={{ color: 'var(--ant-color-warning)' }} />
        ) : (
          <CheckOutlined style={{ color: 'var(--ant-color-success)' }} />
        )}
      </div>
      
      <Title level={2} style={{ marginBottom: 16 }}>
        {missingFields.length > 0 ? 'Almost There!' : 'All Set!'}
      </Title>
      
      {missingFields.length > 0 ? (
        <>
          <Alert
            type="warning"
            message="Missing Required Settings"
            description={
              <div>
                <Paragraph>Please complete the following settings:</Paragraph>
                <ul>
                  {missingFields.map((field, index) => (
                    <li key={index}>{field}</li>
                  ))}
                </ul>
              </div>
            }
            style={{ marginBottom: 24, textAlign: 'left' }}
          />
          <Paragraph style={{ fontSize: 16, color: 'var(--ant-color-text-secondary)' }}>
            Go back and complete these settings to proceed.
          </Paragraph>
        </>
      ) : (
        <Paragraph style={{ fontSize: 16, color: 'var(--ant-color-text-secondary)' }}>
          Your AI assistant is ready to help. Let's start exploring!
        </Paragraph>
      )}

      <div className={styles.stepActions}>
        <Button 
          type="primary"
          size="large"
          onClick={handleSubmit}
          loading={loading}
          disabled={missingFields.length > 0}
          icon={<RocketOutlined />}
          className={styles.customButton}
        >
          Get Started
        </Button>
      </div>
    </div>
  );
} 