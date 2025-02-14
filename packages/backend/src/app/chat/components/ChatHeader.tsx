'use client';

import { Space } from 'antd';
import { useEffect, useState } from 'react';
import styles from './ChatHeader.module.css';
import { LLMProviderEnum } from '@/config/llm-config';
import ProviderModelSelect from '@/app/components/ProviderModelSelect';
import { ProviderSetting, ProviderModel } from '@prisma/client';
import { getConversationSettings, setModelForConversation } from '@/app/actions/conversation';
import { getDefaultProviderAndModel } from '@/app/actions/provider';

interface ChatHeaderProps {
  conversationId?: number;
  onModelSelect?: (provider?: ProviderSetting, model?: ProviderModel | null) => void;
}

export default function ChatHeader({ 
  conversationId, 
  onModelSelect 
}: ChatHeaderProps) {
  const [currentModelId, setCurrentModelId] = useState<number>();
  const [currentProviderId, setCurrentProviderId] = useState<number>();

  useEffect(() => {
    const loadSettings = async () => {
      if (conversationId) {
        const result = await getConversationSettings(conversationId);
        if (result.success) {
          setCurrentModelId(result.data.model.id);
          setCurrentProviderId(result.data.provider.id);
        }
      } else {
        // Load default settings when there's no conversation ID
        try {
          const result = await getDefaultProviderAndModel();
          if (result.success && result.data.provider) {
            setCurrentModelId(result.data.model.id);
            setCurrentProviderId(result.data.provider.id);
          }
        } catch (error) {
          console.error('Failed to load default model:', error);
        }
      }
    };

    loadSettings();
  }, [conversationId]);

  // const handleRagModeChange = async (checked: boolean) => {
  //   if (conversationId) {
  //     await setRagMode(conversationId, checked ? 'graph' : 'naive');
  //   }
  // };

  const handleModelChange = async (provider: ProviderSetting, model: ProviderModel | null) => {
    if (model === null || provider === null) {
      setCurrentModelId(undefined);
      onModelSelect?.(undefined, undefined);
      return;
    }

    setCurrentModelId(model.id);
    if (conversationId) {
      await setModelForConversation(conversationId, model.id);
    }
    onModelSelect?.(provider, model);
  };

  const handleProviderChange = async (providerId: number) => {
    setCurrentProviderId(providerId);
  };

  return (
    <div className={styles.header}>
      <div className={styles.container}>
        <Space size="middle">
          <ProviderModelSelect
            showProviderSelect={true}
            modelId={currentModelId}
            providerId={currentProviderId}
            onModelChange={handleModelChange}

          />
          {/* {conversationId && (
            <Space>
              <span>Graph RAG</span>
              <Switch onChange={handleRagModeChange} defaultChecked />
            </Space>
          )} */}
        </Space>
      </div>
    </div>
  );
} 