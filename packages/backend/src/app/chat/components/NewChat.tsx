'use client'
import ChatInput from './ChatInput';
import styles from './NewChat.module.css';
import { useState } from 'react';
import { createConversationWithMessage } from '@/app/actions/conversation';
import { useRouter } from 'next/navigation';
import { App } from 'antd';
import ChatHeader from './ChatHeader';

export default function NewChat() {
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedModelId, setSelectedModelId] = useState<number>();
  const { message } = App.useApp();
  const router = useRouter();

  const handleSendMessage = async () => {
    if (!inputValue.trim() || loading || !selectedModelId) return;

    try {
      setLoading(true);
      
      // Create new conversation with the first message
      const result = await createConversationWithMessage(inputValue.trim(), selectedModelId);
      if (result.error || !result.data) {
        message.error(result.error || 'Failed to create conversation');
        return;
      }

      // Navigate to the new conversation
      router.push(`/chat/${result.data.id}`);
    } catch (error) {
      message.error('Failed to create conversation');
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleModelSelect = (modelId: number | null) => {
    setSelectedModelId(modelId ?? undefined);
  };
 
  return (
    <div className={styles.container}>
      <ChatHeader 
        onModelSelect={handleModelSelect}
      />
      <div className={styles.content}>
        <div className={styles.welcomeContent}>
          <h1 className={styles.welcomeTitle}>Welcome to Chat</h1>
          <p className={styles.welcomeSubtitle}>How can I help you today?</p>
          <div className={styles.inputWrapper}>
            <ChatInput
              value={inputValue}
              onChange={setInputValue}
              onSend={handleSendMessage}
              disabled={loading}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
