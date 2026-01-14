'use client';

import { useState } from 'react';
import { App } from 'antd';
import { useNavigate } from 'react-router-dom';
import styles from './page.module.css';
import ChatHeader from '../components/ChatHeader';
import ChatInput from '../components/ChatInput';
import { useConversationStore } from '@/store/conversation';

const LAST_MODEL_KEY = 'last_selected_model';

export default function NewChat() {
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedModelId, setSelectedModelId] = useState<string | undefined>();
  const { message } = App.useApp();
  const navigate = useNavigate();
  const createConversationWithMessage = useConversationStore(state => state.createConversationWithMessage);

  const handleSendMessage = async () => {
    if (!inputValue.trim() || loading ) return;

    try {
      setLoading(true);
      
      // Create new conversation with the first message using the store
      const result = await createConversationWithMessage(
        inputValue.trim(), 
        selectedModelId
      );
      
      if (!result.success || !result.data) {
        throw new Error(result.error || 'Failed to create conversation');
      }

      // Navigate to the new conversation
      navigate(`/chat/${result.data.id}`);
    } catch (error) {
      message.error(error instanceof Error ? error.message : 'Failed to create conversation');
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleModelSelect = (providerModelId: string) => {
    setSelectedModelId(providerModelId);
  };
 
  return (
    <div className={styles.container}>
      {/* <ChatHeader onModelSelect={handleModelSelect} /> */}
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
