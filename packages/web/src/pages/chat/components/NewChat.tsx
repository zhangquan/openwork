'use client'
import ChatInput from './ChatInput';
import styles from './NewChat.module.css';
import { useState } from 'react';
import { App } from 'antd';
import { useNavigate } from 'react-router-dom';
import ChatHeader from './ChatHeader';
import { useConversationStore } from '@/store/conversation';

export default function NewChat() {
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedModelId, setSelectedModelId] = useState<string>();
  const { message } = App.useApp();
  const navigate = useNavigate();
  const { createConversationWithMessage } = useConversationStore();

  const handleSendMessage = async () => {
    if (!inputValue.trim() || loading || !selectedModelId) return;

    try {
      setLoading(true);
      
      // Create new conversation with the first message using the store
      const result = await createConversationWithMessage(inputValue.trim(), selectedModelId);
      
      if (!result.success || !result.data) {
        message.error(result.error || 'Failed to create conversation');
        return;
      }

      // Navigate to the new conversation using React Router
      navigate(`/chat/${result.data.id}`);
    } catch (error) {
      console.error('Error creating conversation:', error);
      message.error('Failed to create conversation');
    } finally {
      setLoading(false);
    }
  };

  const handleModelSelect = (providerModelId: string) => {
    setSelectedModelId(providerModelId);
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <ChatHeader onModelSelect={handleModelSelect} />
      </div>
      <div className={styles.content}>
        <div className={styles.inputContainer}>
          <ChatInput
            value={inputValue}
            onChange={setInputValue}
            onSend={handleSendMessage}
            disabled={!selectedModelId}
          />
        </div>
      </div>
    </div>
  );
}
