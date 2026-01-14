import { Space } from 'antd';
import { useEffect, useState } from 'react';
import styles from './ChatHeader.module.css';
import { LLMProviderEnum } from '@/config/llm-config';
import ProviderModelSelect from './ProviderModelSelect';
import { ProviderSetting, ProviderModel } from '@prisma/client';
import { useConversationStore } from '@/store/conversation';
import { useProviderStore } from '@/store/provider';

interface ChatHeaderProps {
  conversationId?: string;
  onModelSelect?: (providerModelId: string) => void;
}

export default function ChatHeader({ 
  conversationId, 
  onModelSelect 
}: ChatHeaderProps) {
  const [provideModelId, setProvideModelId] = useState<string>();
  const { fetchConversation, currentConversation } = useConversationStore();
  const { getDefaultProviderAndModel } = useProviderStore();

  useEffect(() => {
    const loadSettings = async () => {
      if (conversationId) {
        await fetchConversation(conversationId);
        const { currentConversation, error } = useConversationStore.getState();
        
        if (currentConversation?.chatConfig) {
          const chatConfig = currentConversation.chatConfig as any;
          if (chatConfig?.modelConfig?.modelId) {
            setProvideModelId(chatConfig.modelConfig.modelId);
          }
        }
      } else {
        // First check localStorage
        const savedModelId = localStorage.getItem('lastUsedModelId');
        if (savedModelId) {
          setProvideModelId(savedModelId);
        } else {
          // If no localStorage value, get default from server
          try {
            const defaultPair = await getDefaultProviderAndModel();
            const { provider, model } = defaultPair;
            if (provider && model) {
              const modelId = `${provider.provider}:${model.name}`;
              setProvideModelId(modelId);
              localStorage.setItem('lastUsedModelId', modelId);
            }
          } catch (error) {
            console.error('Failed to get default provider and model:', error);
          }
        }
      }
    };
    loadSettings();
  }, [conversationId, fetchConversation, getDefaultProviderAndModel]);

  // const handleRagModeChange = async (checked: boolean) => {
  //   if (conversationId) {
  //     await setRagMode(conversationId, checked ? 'graph' : 'naive');
  //   }
  // };

  const handleModelChange = async (providerModelId: string) => {
    if (onModelSelect) {
      onModelSelect(providerModelId);
    } else {
      if (!conversationId) {
        // Just save to localStorage for new conversations
        localStorage.setItem('lastUsedModelId', providerModelId);
        setProvideModelId(providerModelId);
      }
    }
  };

  return (
    <div className={styles.header}>
      <div className={styles.container}>
        <Space size="middle">
          <ProviderModelSelect
            provideModelId={provideModelId}
            onModelChange={handleModelChange}
            showProviderSelect={true}
          />
          {/* <ProviderModelSelect
            showProviderSelect={true}
            modelId={currentModelId}
            providerId={currentProviderId}
            onModelChange={handleModelChange}

          /> */}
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