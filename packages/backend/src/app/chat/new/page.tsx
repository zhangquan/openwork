'use client';

import { useState } from 'react';
import { App } from 'antd';
import { useRouter } from 'next/navigation';
import styles from './page.module.css';
import ChatHeader from '../components/ChatHeader';
import ChatInput from '../components/ChatInput';
import { createConversationWithMessage } from '@/app/actions/conversation';
import { ProviderModel } from '@prisma/client';
import { ProviderSetting } from '@prisma/client';

export default function NewChat() {
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedModel, setSelectedModel] = useState<ProviderModel | null>(null);
  const { message } = App.useApp();
  const router = useRouter();

  const handleSendMessage = async () => {
    if (!inputValue.trim() || loading ) return;

    try {
      setLoading(true);
      
      // Create new conversation with the first message
      const result = await createConversationWithMessage(inputValue.trim(), selectedModel?.id);
      if (result.error || !result.data) {
        throw new Error(result.error || 'Failed to create conversation');
      }

      // Navigate to the new conversation
      router.push(`/chat/${result.data.id}`);
    } catch (error) {
      message.error(error instanceof Error ? error.message : 'Failed to create conversation');
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleModelSelect = (provider?: ProviderSetting, model?: ProviderModel | null) => {
    setSelectedModel(model || null);
  };
 
  return (
    <div className={styles.container}>
      <ChatHeader onModelSelect={handleModelSelect} />
      <div className={styles.content}>
        <div className={styles.welcomeContent}>
          <h1 className={styles.welcomeTitle}>Welcome to Chat</h1>
          <p className={styles.welcomeSubtitle}>How can I help you today?</p>
          <div className={styles.inputWrapper}>
            <ChatInput
              value={inputValue}
              onChange={setInputValue}
              onSend={handleSendMessage}
          
            />
          </div>
        </div>
      </div>
    </div>
  );
}
