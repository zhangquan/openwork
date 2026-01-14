import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { App } from 'antd';
import { ProviderModel, ProviderSetting } from '@prisma/client';
import { useConversationStore } from '../../store/conversation';
import ChatClient from './components/chat-client';
import ChatHeader from './components/ChatHeader';
import styles from './page.module.css';
import { useSettingsStore } from '@/store/settings';

export default function ChatPage() {
  const { id } = useParams();
  const { message } = App.useApp();
  const conversationId = id as string;
  const [provideModelId, setProvideModelId] = useState<string>();
  const { fetchConversation, setModelForConversation } = useConversationStore();
  const { settings } = useSettingsStore()

  const onModelSelect = async (providerModelId: string) => {
    const result = await setModelForConversation(
      conversationId,
      providerModelId
    );

    if (!result.success) {
      message.error(result.error || 'Failed to update chat settings');
    } else {
      message.success('Chat settings updated successfully');
      setProvideModelId(providerModelId);
    }
  }

  useEffect(() => {
    const fetchSettings = async () => {
      await fetchConversation(conversationId);
      const { currentConversation, error } = useConversationStore.getState();

      if (error) {
        message.error(error);
        return;
      }

      if (currentConversation?.chatConfig) {
        const chatConfig = currentConversation.chatConfig as any;
        if (chatConfig?.modelConfig?.modelId) {
          setProvideModelId(chatConfig.modelConfig.modelId);
        }
      }
    }
    fetchSettings();
  }, [conversationId]);

  // Ensure we have string values for the required props
  const embeddingModelId = settings?.embeddingModelId || '';
  const safeProvideModelId = provideModelId || '';

  return (
    <div className={styles.container}>
     
      <div className={styles.content}>
        <ChatClient
        
          conversationId={conversationId} 
        />
      </div>
    </div>
  );
} 