import React, { useEffect, useState, useRef, useCallback, useMemo } from 'react';
import { List, App, Button } from 'antd';
import styles from './ChatClient.module.css';
import ChatInput from './ChatInput';
import { IMessage, IMessageWithStatus, MessageStatus, IConversation, ChatConfig, AgentType, WebSearch, Crawl } from '@/types/conversation';
import MessageBubble from './MessageBubble';
import { processStreamContent, processMessages } from '../utils/messageProcessing';
import { Message } from '@/types/chat';
import { DEFAULT_CONVERSATION_TITLE } from '@/lib/constants';
import { ID } from '@/types/common';
import { useConversationStore } from '@/store/conversation';
import { useChatStore } from '@/store/chat';
import { DownOutlined } from '@ant-design/icons';

interface ChatClientProps {
  conversationId: ID;
}


const MessageLoading = () => {
  const msg = {
    role: 'assistant',
    content: '思考中...',
    status: MessageStatus.Streaming
  }
  return <MessageBubble
    msg={msg as IMessageWithStatus}
    showToolbar={false}
    isRagOpen={false}
    isThinkingOpen={false}
    onRagToggle={() => { }}
    onThinkingToggle={() => { }}
    onCopy={() => { }}
    onResend={() => { }}
    onAddToKnowledge={() => { }}
  />
}

// Extracted MessageList component with proper typing
interface MessageListProps {
  messages: IMessageWithStatus[];
  onRagToggle: (messageId: ID | undefined) => void;
  onThinkingToggle: (messageId: ID | undefined) => void;
  onCopy: (content: string) => void;
  onResend: (content: string) => void;
  onAddToKnowledge: (content: string) => void;
}

// Using a regular function component instead of React.memo
function MessageList({
  messages,
  onRagToggle,
  onThinkingToggle,
  onCopy,
  onResend,
  onAddToKnowledge
}: MessageListProps) {
  return (
    <List
      dataSource={messages}
      renderItem={(msg: IMessageWithStatus) => (
        <MessageBubble
          key={msg.id}
          msg={msg}
          isRagOpen={msg.ragOpen || false}
          isThinkingOpen={msg.thinkingOpen || false}
          onRagToggle={() => onRagToggle(msg.id)}
          onThinkingToggle={() => onThinkingToggle(msg.id)}
          onCopy={onCopy}
          onResend={onResend}
          onAddToKnowledge={onAddToKnowledge}
        />
      )}
    />
  );
}

export default function ChatClient({ conversationId }: ChatClientProps) {
  const { message } = App.useApp();

  // Chat store state
  const {
    messages: storeMessages,
    newMessage: storeNewMessage,
    loading: storeLoading,
    setMessages: setStoreMessages,
    setNewMessage: setStoreNewMessage,
    setLoading: setStoreLoading,
    streamChat,
    cancelChat,
    getChatHistory,
    setCurrentConversationId
  } = useChatStore();

  // UI state
  const [processedMessages, setProcessedMessages] = useState<IMessageWithStatus[]>([]);
  const [processedNewMessage, setProcessedNewMessage] = useState<IMessageWithStatus | null>(null);
  const [newMessageRagOpen, setNewMessageRagOpen] = useState(false);
  const [newMessageThinkingOpen, setNewMessageThinkingOpen] = useState(false);
  const [userHasScrolled, setUserHasScrolled] = useState(false);
  const [conversation, setConversation] = useState<IConversation | null>(null);
  const [isInitialLoading, setIsInitialLoading] = useState(true);

  // Chat configuration state
  const [chatConfig, setChatConfig] = useState<ChatConfig>({
    agent: AgentType.AGENT,
    tools: {
      knowledge: true
    },
    modelConfig: {
      modelId: '',
      num_ctx: 4096
    }
  });

  // Refs
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Store hooks
  const { fetchConversation, updateConversation, saveChatConfig, } = useConversationStore();

  // Scroll handling with throttling
  const forceScrollToBottom = useCallback(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, []);

  const scrollToBottom = useCallback(() => {
    if (!userHasScrolled && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [userHasScrolled]);

  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    const element = e.target as HTMLDivElement;
    const isScrolledToBottom =
      Math.abs((element.scrollHeight - element.scrollTop) - element.clientHeight) < 10;

    setUserHasScrolled(!isScrolledToBottom);
  }, []);

  // Message processing
  useEffect(() => {
    if (storeMessages.length > 0) {
      const convertedMessages: IMessage[] = storeMessages.map(msg => ({
        id: msg.id || String(Math.random()),
        role: msg.role as 'user' | 'assistant' | 'system',
        content: msg.content,
        conversationId: conversationId,
        createdAt: msg.createdAt || new Date(),
        updatedAt: msg.createdAt || new Date()
      }));

      setProcessedMessages(processMessages(convertedMessages));
    } else {
      setProcessedMessages([]);
    }
  }, [storeMessages, conversationId]);

  useEffect(() => {
    if (storeNewMessage) {
      const convertedMessage: IMessage = {
        id: storeNewMessage.id || String(Math.random()),
        role: storeNewMessage.role as 'user' | 'assistant' | 'system',
        content: storeNewMessage.content,
        conversationId: conversationId,
        createdAt: storeNewMessage.createdAt || new Date(),
        updatedAt: storeNewMessage.createdAt || new Date()
      };

      const processed = processMessages([convertedMessage])[0];
      processed.status = MessageStatus.Streaming;
      setProcessedNewMessage(processed);

      // Auto-open RAG and thinking panels for new messages
      setNewMessageRagOpen(true);
      setNewMessageThinkingOpen(true);
    } else {
      setProcessedNewMessage(null);
    }
  }, [storeNewMessage, conversationId]);

  // Data fetching
  const fetchConversationData = useCallback(async () => {
    await fetchConversation(conversationId);
    const { currentConversation, error } = useConversationStore.getState();

    if (error) {
      message.error(error);
      return;
    }

    if (currentConversation) {
      setConversation(currentConversation);

      if (currentConversation.chatConfig) {
        try {
          const config = currentConversation.chatConfig as unknown as ChatConfig;

          if (config && typeof config === 'object') {
            setChatConfig(config);
          }
        } catch (error) {
          console.error('Error parsing chat config:', error);
          setDefaultChatConfig(AgentType.AGENT);
        }
      } else {
        setDefaultChatConfig(AgentType.AGENT);
      }
    }
  }, [conversationId]);

  const setDefaultChatConfig = useCallback((agentType = AgentType.AGENT) => {
    // Get the default chat config from the conversation store
    const defaultConfig = useConversationStore.getState().setDefaultChatConfig(agentType);
    setChatConfig(defaultConfig);
  }, []);

  const fetchMessages = useCallback(async () => {
    try {
      setStoreLoading(true);
      setIsInitialLoading(true);
      const result = await getChatHistory(conversationId.toString());

      if (!result.success) {
        message.error(result.error || 'Failed to fetch messages');
        return;
      }

      if (result.data && result.data.length > 0) {
        const formattedMessages: Message[] = result.data.map((msg: any) => ({
          id: msg.id || String(Math.random()),
          role: msg.role,
          content: msg.content,
          createdAt: new Date(msg.createdAt)
        }));
        setStoreMessages(formattedMessages);
      } else {
        setStoreMessages([]);
      }
    } catch (error) {
      console.error('Error fetching messages:', error);
      message.error('Failed to fetch messages');
    } finally {
      setStoreLoading(false);
      setIsInitialLoading(false);
    }
  }, [conversationId, getChatHistory, message, setStoreLoading, setStoreMessages]);

  // Message actions
  const handleCopyMessage = useCallback((content: string) => {
    navigator.clipboard.writeText(content);
    message.success('已复制到剪贴板');
  }, [message]);

  const handleResendMessage = useCallback(async (content: string) => {
    setUserHasScrolled(false);
    await handleSendMessage(content);
  }, []);

  const handleAddToKnowledge = useCallback(async (content: string) => {
    try {
      // This is a placeholder for the actual implementation
      message.success('已添加到知识库');
    } catch (error) {
      message.error('添加到知识库失败');
      console.error('Failed to add to knowledge base:', error);
    }
  }, [message]);

  // Toggle handlers
  const handleRagToggle = useCallback((messageId: ID | undefined) => {
    if (processedNewMessage && messageId === processedNewMessage.id) {
      setNewMessageRagOpen(prev => !prev);
    } else if (messageId) {
      setProcessedMessages(prev => prev.map(m =>
        m.id === messageId ? { ...m, ragOpen: !m.ragOpen } : m
      ));
    }
  }, [processedNewMessage]);

  const handleThinkingToggle = useCallback((messageId: ID | undefined) => {
    if (processedNewMessage && messageId === processedNewMessage.id) {
      setNewMessageThinkingOpen(prev => !prev);
    } else if (messageId) {
      setProcessedMessages(prev => prev.map(m =>
        m.id === messageId ? { ...m, thinkingOpen: !m.thinkingOpen } : m
      ));
    }
  }, [processedNewMessage]);

  // Message sending
  const handleSendMessage = useCallback(async (messageContent: string) => {
    const content = messageContent.trim();
    if (!content || storeLoading) return;

    setStoreLoading(true);
    setIsInitialLoading(false);
    setUserHasScrolled(false);

    try {
      // Update conversation title if it's the first message
      if (processedMessages.length === 0 && conversation?.name === DEFAULT_CONVERSATION_TITLE) {
        const titleContent = content.length > 50 ? content.slice(0, 47) + '...' : content;
        const updateResult = await updateConversation(conversationId, titleContent);
        if (updateResult.success) {
          setConversation(prev => prev ? { ...prev, name: titleContent } : prev);
        }
      }

      const userMessage: Message = {
        role: 'user',
        content: content,
        createdAt: new Date()
      };

      forceScrollToBottom();

      // Stream the assistant's response
      await streamChat(
        conversationId.toString(),
        userMessage,
        chatConfig as any // Type assertion to avoid type mismatch between different ChatConfig types
      );

      // Fetch updated messages after streaming completes
      // await fetchMessages();

    } catch (error) {
      console.error('Error:', error);
      message.error('Failed to send message');
    } finally {
      setStoreLoading(false);
    }
  }, [
    storeLoading,
    processedMessages.length,
    conversation,
    updateConversation,
    conversationId,
    forceScrollToBottom,
    streamChat,
    chatConfig,
    fetchMessages,
    message,
    setStoreLoading
  ]);

  // Cancel message generation
  const handleCancelMessage = useCallback(async () => {
    if (!storeLoading || !conversationId) return;

    try {
      const result = await cancelChat(conversationId.toString());

      if (result.success) {
        message.success('Message generation cancelled');
        setStoreLoading(false);
      } else {
        message.error('Failed to cancel: ' + result.error);
      }
    } catch (error) {
      console.error('Error cancelling message:', error);
      message.error('Failed to cancel message');
    }
  }, [storeLoading, conversationId, cancelChat, message, setStoreLoading]);

  // Config change handler
  const handleConfigChange = useCallback((config: ChatConfig) => {
    setChatConfig(prev => {
      // If agent type has changed, use the default configuration for that agent type
      if (config.agent && config.agent !== prev.agent) {
        // We'll set the new agent type but let setDefaultChatConfig handle the rest
        // in a separate effect
        const newConfig = {
          ...prev,
          agent: config.agent
        };

        // Schedule the default config to be applied in the next tick
        setTimeout(() => setDefaultChatConfig(config.agent), 0);

        return newConfig;
      }

      const updatedConfig: ChatConfig = {
        ...prev,
        ...config,
        tools: {
          ...prev.tools,
          ...(config.tools || {})
        },
        modelConfig: {
          ...(prev.modelConfig || {}),
          ...(config.modelConfig || {}),
          modelId: config.modelConfig?.modelId || prev.modelConfig?.modelId || '',
          num_ctx: (config.modelConfig?.num_ctx || prev.modelConfig?.num_ctx || 4096)
        }
      };

      // Save the updated configuration
      saveChatConfig(conversationId.toString(), updatedConfig)
        .then(result => {
          if (result.error) {
            message.error('Failed to save chat configuration: ' + result.error);
          }
        })
        .catch(error => {
          console.error('Error saving chat configuration:', error);
          message.error('Failed to save chat configuration');
        });

      return updatedConfig;
    });
  }, [conversationId, message, saveChatConfig, setDefaultChatConfig]);

  // Effects
  useEffect(() => {
    fetchConversationData();
    fetchMessages();

    // Set up the chat store with the current conversation ID
    setCurrentConversationId(conversationId.toString());

    return () => {
      // Clean up when component unmounts
      setCurrentConversationId(null);
    };
  }, [conversationId, fetchConversationData, fetchMessages, setCurrentConversationId]);

  useEffect(() => {
    // Throttled scroll with timeout
    const timeoutId = setTimeout(() => {
      scrollToBottom();
    }, 100);

    return () => clearTimeout(timeoutId);
  }, [processedMessages, processedNewMessage, scrollToBottom]);

  // Memoized message handlers for better performance
  const messageHandlers = useMemo(() => ({
    onRagToggle: handleRagToggle,
    onThinkingToggle: handleThinkingToggle,
    onCopy: handleCopyMessage,
    onResend: handleResendMessage,
    onAddToKnowledge: handleAddToKnowledge
  }), [
    handleRagToggle,
    handleThinkingToggle,
    handleCopyMessage,
    handleResendMessage,
    handleAddToKnowledge
  ]);

  return (
    <div className={styles.container}>
      <div className={styles.messageList} onScroll={handleScroll}>
        <MessageList
          messages={processedMessages}
          {...messageHandlers}
        />

        {storeLoading && !isInitialLoading && !processedNewMessage && <MessageLoading />}

        {processedNewMessage && (
          <MessageBubble
            msg={processedNewMessage}
            showToolbar={false}
            isRagOpen={newMessageRagOpen}
            isThinkingOpen={newMessageThinkingOpen}
            onRagToggle={() => handleRagToggle(processedNewMessage.id)}
            onThinkingToggle={() => handleThinkingToggle(processedNewMessage.id)}
            onCopy={handleCopyMessage}
            onResend={handleResendMessage}
            onAddToKnowledge={handleAddToKnowledge}
          />
        )}

        <div ref={messagesEndRef} />
      </div>

      {userHasScrolled && (
        <div className={styles.scrollToBottomButtonContainer}>
          <Button 
            type="default" 
            shape="circle" 
            icon={<DownOutlined style={{ color: '#999' }} />} 
            onClick={forceScrollToBottom}
            className={styles.scrollToBottomButton}
          />
        </div>
      )}

      <ChatInput
        onSend={handleSendMessage}
        disabled={storeLoading}
        onConfigChange={handleConfigChange}
        config={chatConfig}
        onCancel={handleCancelMessage}
      />
    </div>
  );
} 