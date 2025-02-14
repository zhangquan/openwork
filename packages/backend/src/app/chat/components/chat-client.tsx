'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { List, App } from 'antd';
import { getMessages, createMessage } from '../../actions/message';
import { streamChat } from '../../actions/llm';

import { readStreamableValue } from 'ai/rsc';
import styles from './ChatClient.module.css';
import ChatInput from './ChatInput';
import { IMessage, IMessageWithStatus, MessageStatus, IConversation } from '@/types/conversation';
import { getConversation } from '../../actions/conversation';
import { defaultSettings } from '@/lib/settings';
import { createDocument } from '../../actions/documents';
import MessageBubble from './MessageBubble';
import { processStreamContent, processMessages } from '../utils/messageProcessing';

interface ChatClientProps {
  conversationId: number;
}

const MessageLoading = () => {
  const msg = {
    role: 'assistant',
    content: '加载...',
    status: MessageStatus.Streaming
  }
  return <MessageBubble 
    msg={msg as IMessageWithStatus}
    showToolbar={false}
    isRagOpen={false}
    isThinkingOpen={false}
    onRagToggle={() => {}}
    onThinkingToggle={() => {}}
    onCopy={() => {}}
    onResend={() => {}}
    onAddToKnowledge={() => {}}
  />
}

export default function ChatClient({ conversationId }: ChatClientProps) {
  const { message } = App.useApp();
  const [messages, setMessages] = useState<IMessageWithStatus[]>([]);
  const [newMessage, setNewMessage] = useState<IMessageWithStatus | undefined>();
  const [newMessageRagOpen, setNewMessageRagOpen] = useState<boolean>(false);
  const [newMessageThinkingOpen, setNewMessageThinkingOpen] = useState<boolean>(false);
  const [loading, setLoading] = useState(false);

  const [userHasScrolled, setUserHasScrolled] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const initialResponseSent = useRef(false);
  const [conversation, setConversation] = useState<IConversation>();

  // 滚动到最新消息
  const scrollToBottom = () => {
    if (!userHasScrolled) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // 处理用户滚动事件
  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const element = e.target as HTMLDivElement;
    const isScrolledToBottom = element.scrollHeight - element.scrollTop === element.clientHeight;

    if (!isScrolledToBottom) {
      setUserHasScrolled(true);
    } else {
      setUserHasScrolled(false);
    }
  };

  const updateMessages = (messages: IMessage[]) => {
    setMessages(processMessages(messages));
  }

  const addOrUpdateMessage = (message: IMessage) => {
    const msg = processMessages([message])[0];

    setMessages(prev => {
      const hasMessage = prev.find(m => m.id === msg.id);
      if (hasMessage) {
        return prev.map(m => m.id === msg.id ? msg : m);
      } else {
        return [...prev, msg];
      }
    });
  }

  const fetchConversation = async () => {
    const result = await getConversation(conversationId);
    if (result.error) {
      message.error(result.error);
    } else {
      if (result.data) {
        setConversation(result.data as IConversation);
      }
    }
  }

  const fetchMessages = async () => {
    const result = await getMessages(conversationId);
    if (result.error) {
      message.error(result.error);
    } else if (result.data) {
      updateMessages(result.data);

      if (!initialResponseSent.current && result.data.length === 1 && result.data[0].role === 'user') {
        initialResponseSent.current = true;
        handleSendMessage(result.data[0].content, false);
      } else {
        setTimeout(scrollToBottom, 100);
      }
    }
  };

  const handleCopyMessage = useCallback((content: string) => {
    navigator.clipboard.writeText(content);
    message.success('已复制到剪贴板');
  }, []);

  const handleResendMessage = useCallback(async (content: string) => {
    setUserHasScrolled(false);
    await handleSendMessage(content);
  }, []);

  const handleAddToKnowledge = useCallback(async (content: string) => {
    try {
      const result = await createDocument({
        title: content.slice(0, 50),
        content: content,
        fileType: 'txt',
        tags: 'chat'
      });

      if (result.error) {
        message.error(result.error);
      } else {
        message.success('已添加到知识库');
      }
    } catch (error) {
      message.error('添加到知识库失败');
      console.error('Failed to add to knowledge base:', error);
    }
  }, []);

  // 状态切换处理函数
  const handleRagToggle = useCallback((messageId: number | undefined) => {
    if (newMessage && messageId === newMessage.id) {
      setNewMessageRagOpen(prev => !prev);
    } else if (messageId) {
      setMessages(prev => prev.map(m => 
        m.id === messageId ? { ...m, ragOpen: !m.ragOpen } : m
      ));
    }
  }, [newMessage]);

  const handleThinkingToggle = useCallback((messageId: number | undefined) => {
    if (newMessage && messageId === newMessage.id) {
      setNewMessageThinkingOpen(prev => !prev);
    } else if (messageId) {
      setMessages(prev => prev.map(m => 
        m.id === messageId ? { ...m, thinkingOpen: !m.thinkingOpen } : m
      ));
    }
  }, [newMessage]);

  // 发送消息并获取AI响应
  const handleSendMessage = async (messageContent: string, createUserMessage: boolean = true) => {
    const content = messageContent.trim();
    if (!content || loading) return;
    setLoading(true);
    try {
      if (createUserMessage) {
        const userResult = await createMessage(conversationId, content, 'user');
        if (!userResult) throw new Error('创建用户消息失败');
        if (userResult.error) {
          message.error(userResult.error);
          return;
        }
        if (userResult.data) {
          addOrUpdateMessage(userResult.data);
        }
      }

      const { newMessage } = await streamChat({
        role: 'user',
        content,
        conversationId
      }, true);

      let textContent = '';
      let tempId = Math.random();

      try {
        for await (const delta of readStreamableValue(newMessage)) {
          textContent += delta;
          const processed = processStreamContent(textContent);
          if (textContent) {
            setLoading(false);
          }

          setNewMessage({
            id: tempId,
            role: 'assistant',
            rag: processed.rag,
            content: processed.content,
            thinking: processed.thinking,
            status: processed.status,
            thinkingOpen: false,
            ragOpen: false
          });
        }

        const assistantResult = await createMessage(
          conversationId,
          textContent,
          'assistant'
        );
        if (assistantResult.error) {
          message.error(assistantResult.error);
        } else {
          if (assistantResult.data) {
            addOrUpdateMessage(assistantResult.data);
            setNewMessage(undefined);
          }
        }
      } catch (error) {
        console.error('Stream error:', error);
        message.error('读取 AI 响应失败');
      }
    } catch (error) {
      message.error('发送消息失败');
      console.error('Send error:', error);
    } finally {
      setLoading(false);
    }
  }

  const renderCompleteMessage = useCallback(() => {
    return <List
      dataSource={messages}
      renderItem={(msg) => (
        <MessageBubble 
          msg={msg}
          isRagOpen={msg.ragOpen || false}
          isThinkingOpen={msg.thinkingOpen || false}
          onRagToggle={() => handleRagToggle(msg.id)}
          onThinkingToggle={() => handleThinkingToggle(msg.id)}
          onCopy={handleCopyMessage}
          onResend={handleResendMessage}
          onAddToKnowledge={handleAddToKnowledge}
        />
      )}
    />
  }, [messages, handleRagToggle, handleThinkingToggle, handleCopyMessage, handleResendMessage, handleAddToKnowledge]);

  useEffect(() => {
    fetchConversation();
    fetchMessages();
  }, [conversationId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, newMessage]);

  return (
    <div className={styles.container}>
      <div className={styles.messageList} onScroll={handleScroll}>
        {renderCompleteMessage()}
        {loading && <MessageLoading />}
        {newMessage && (
          <MessageBubble 
            msg={newMessage} 
            showToolbar={false}
            isRagOpen={newMessageRagOpen}
            isThinkingOpen={newMessageThinkingOpen}
            onRagToggle={() => handleRagToggle(newMessage.id)}
            onThinkingToggle={() => handleThinkingToggle(newMessage.id)}
            onCopy={handleCopyMessage}
            onResend={handleResendMessage}
            onAddToKnowledge={handleAddToKnowledge}
          />
        )}
        <div ref={messagesEndRef} />
      </div>
      <ChatInput
        onSend={handleSendMessage}
        disabled={loading}
      />
    </div>
  );
} 