import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import rehypeSanitize from 'rehype-sanitize';
import rehypeHighlight from 'rehype-highlight'
import { IMessageWithStatus } from '@/types/conversation';
import styles from './MessageContent.module.css';


interface MessageContentProps {
  msg: IMessageWithStatus;
}

const MessageContent = React.memo(({ msg }: MessageContentProps) => {
  if (msg.role === 'system') {
    return null;
  }
  if (msg.role === 'user') {
    return <div className={styles.userContent}>
      {msg.content.split('\n').map((line, i) => (
        <React.Fragment key={i}>
          {line}
          {i < msg.content.split('\n').length - 1 && <br />}
        </React.Fragment>
      ))}
    </div>;
  }

  return (
    <div className={styles.markdownContent}>
      <div className='markdown-body'>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeHighlight, rehypeRaw, rehypeSanitize]}
        components={{
          pre: ({ node, ...props }) => (
            <pre className={styles.codeBlock} {...props} />
          ),
          code: ({ node, className, ...props }) => {
            const isInline = !className || !className.includes('language-');
            return (
              <code className={isInline ? styles.inlineCode : styles.codeBlock} {...props} />
            );
          },
        }}
      >
        {msg.content}
      </ReactMarkdown>
      </div>
    </div>
  );
});

MessageContent.displayName = 'MessageContent';

export default MessageContent; 