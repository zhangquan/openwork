import React from 'react';
import { Avatar } from 'antd';
import { UserOutlined, RobotOutlined } from '@ant-design/icons';
import { IMessageWithStatus } from '@/types/conversation';
import styles from './ChatClient.module.css';
import MessageRag from './MessageRag';
import MessageThinking from './MessageThinking';
import MessageContent from './MessageContent';
import MessageToolbar from './MessageToolbar';

interface MessageBubbleProps {
  msg: IMessageWithStatus;
  showToolbar?: boolean;
  isRagOpen: boolean;
  isThinkingOpen: boolean;
  onRagToggle: () => void;
  onThinkingToggle: () => void;
  onCopy: (content: string) => void;
  onResend: (content: string) => void;
  onAddToKnowledge: (content: string) => void;
}

const MessageBubble = React.memo(({ 
  msg, 
  showToolbar = true,
  isRagOpen,
  isThinkingOpen,
  onRagToggle,
  onThinkingToggle,
  onCopy,
  onResend,
  onAddToKnowledge
}: MessageBubbleProps) => {
  return <div className={`${styles.messageItem} ${styles[msg.role]}`}>
    <div className={`${styles.messageContent} ${styles[msg.role]}`}>
      <Avatar
        icon={msg.role === 'user' ? <UserOutlined /> : <RobotOutlined />}
        className={styles.avatar}
        style={{
          backgroundColor: msg.role === 'user' ? '#1677ff' : '#00b96b',
        }}
      />
      <div className={styles.messageBody}>
        <div className={`${styles.bubble} ${styles[msg.role]}`}>
          <MessageRag 
            msg={msg}
            isOpen={isRagOpen}
            onToggle={onRagToggle}
          />
          <MessageThinking 
            msg={msg}
            isOpen={isThinkingOpen}
            onToggle={onThinkingToggle}
          />
          <MessageContent msg={msg} />
        </div>
        {showToolbar && (
          <MessageToolbar 
            msg={msg} 
            onCopy={onCopy}
            onResend={onResend}
            onAddToKnowledge={onAddToKnowledge}
          />
        )}
      </div>
    </div>
  </div>
});

MessageBubble.displayName = 'MessageBubble';

export default MessageBubble; 