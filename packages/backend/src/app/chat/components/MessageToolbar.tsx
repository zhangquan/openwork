import React from 'react';
import { Button, Tooltip } from 'antd';
import { CopyOutlined, RedoOutlined, DatabaseOutlined } from '@ant-design/icons';
import { IMessageWithStatus } from '@/types/conversation';
import styles from './ChatClient.module.css';

interface MessageToolbarProps {
  msg: IMessageWithStatus;
  onCopy: (content: string) => void;
  onResend: (content: string) => void;
  onAddToKnowledge: (content: string) => void;
}

const MessageToolbar = React.memo(({ msg, onCopy, onResend, onAddToKnowledge }: MessageToolbarProps) => {
  return <div className={styles.messageActions}>
    <Tooltip title="复制">
      <Button
        type="text"
        icon={<CopyOutlined />}
        onClick={() => onCopy(msg.content)}
      />
    </Tooltip>
    <Tooltip title="重新发送">
      <Button
        type="text"
        icon={<RedoOutlined />}
        onClick={() => onResend(msg.content)}
      />
    </Tooltip>
    {msg.role === 'assistant' && (
      <>
        <Tooltip title="加入知识库">
          <Button
            type="text"
            icon={<DatabaseOutlined />}
            onClick={() => onAddToKnowledge(msg.content)}
          />
        </Tooltip>
      </>
    )}
  </div>
});

MessageToolbar.displayName = 'MessageToolbar';

export default MessageToolbar; 