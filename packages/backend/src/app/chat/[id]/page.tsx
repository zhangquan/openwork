'use client';
import { useEffect, useState } from 'react';
import ChatClient from '../components/chat-client';
import ChatHeader from '../components/ChatHeader';
import { getConversationSettings, setModelForConversation } from '../../actions/conversation';
import styles from './page.module.css';
import { useParams } from 'next/navigation';
import { App } from 'antd';
import { ProviderModel } from '@prisma/client';
import { ProviderSetting } from '@prisma/client';

export default function ChatPage() {
  const { id } = useParams();
  const { message } = App.useApp();
  const conversationId = parseInt(id as string);
  const [modelId, setModelId] = useState<number>();

  const onModelSelect = async (provider?: ProviderSetting, model?: ProviderModel | null) => {
    if (!model) {
      setModelId(undefined);
      return;
    }

    const result = await setModelForConversation(
      conversationId, 
      model.id
    );
    
    if (result.error) {
      message.error(result.error);
    } else {
      message.success('Chat settings updated successfully');
      setModelId(model.id);
    }
  }

  useEffect(() => {
    const fetchSettings = async () => {
      const result = await getConversationSettings(conversationId);
      if (result.error) {
        message.error(result.error);
      } else {
        setModelId(result.data.model.id);
      }
    }
    fetchSettings();
  }, [conversationId]);

  return (
    <div className={styles.container}>
      <ChatHeader 
        conversationId={conversationId} 
        onModelSelect={onModelSelect}
      />
      <div className={styles.content}>
        <ChatClient conversationId={conversationId} />
      </div>
    </div>
  );
} 