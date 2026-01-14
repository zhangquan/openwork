import React from 'react';
import { Button, Space, Tooltip } from 'antd';
import { EyeOutlined, SyncOutlined } from '@ant-design/icons';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import rehypeSanitize from 'rehype-sanitize';
import { IMessageWithStatus } from '@/types/conversation';
import styles from './ChatClient.module.css';

interface MessageRagProps {
  msg: IMessageWithStatus;
  isOpen: boolean;
  onToggle: () => void;
}

const MessageRag = React.memo(({ msg, isOpen, onToggle }: MessageRagProps) => {
  if (!msg.rag?.content || !msg.rag.content.trim()) return null;

  return (
    <div className={styles.ragContainer}>
      <div className={styles.ragIndicator}>
        <div>
          <Space className={styles.thinkingText}>
            <span>相关知识</span>
            {/* <SyncOutlined spin /> */}
          </Space>
        </div>
        <Tooltip title="查看相关知识">
          <Button
            type="text"
            icon={<EyeOutlined />}
            onClick={onToggle}
            className={styles.ragButton}
          />
        </Tooltip>
      </div>
      {isOpen && (
        <div className={styles.ragContent}>
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            rehypePlugins={[rehypeRaw, rehypeSanitize]}
          >
            {msg.rag.content}
          </ReactMarkdown>
        </div>
      )}
    </div>
  );
});

MessageRag.displayName = 'MessageRag';

export default MessageRag; 