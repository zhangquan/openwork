import React from 'react';
import { Button, Space, Tooltip } from 'antd';
import { EyeOutlined, SyncOutlined } from '@ant-design/icons';
import { IMessageWithStatus, MessageStatus } from '@/types/conversation';
import styles from './ChatClient.module.css';

interface MessageThinkingProps {
  msg: IMessageWithStatus;
  isOpen: boolean;
  onToggle: () => void;
}

const MessageThinking = React.memo(({ msg, isOpen, onToggle }: MessageThinkingProps) => {
  if (!msg.thinking?.content || !msg.thinking.content.trim()) return null;

  const isThinking = msg.status === MessageStatus.Thinking;

  return <div className={styles.thinkingContainer}>
    <div className={styles.thinkingIndicator}>
      <div>
        <Space>
          <span className={styles.thinkingText}>思考</span>
          {isThinking && <SyncOutlined spin />}
        </Space>
      </div>
      <Tooltip title="查看思考过程">
        <Button
          type="text"
          icon={<EyeOutlined />}
          onClick={onToggle}
          className={styles.ragButton}
        />
      </Tooltip>
    </div>
    {isOpen && <div className={styles.thinkingContent}>{msg.thinking.content}</div>}
  </div>
});

MessageThinking.displayName = 'MessageThinking';

export default MessageThinking; 