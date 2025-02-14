'use client';

import { Input, Button } from 'antd';
import { 
  SendOutlined, 
  LinkOutlined,
  PictureOutlined,
  ScissorOutlined,
  PhoneOutlined,
  AudioOutlined,
  UpOutlined
} from '@ant-design/icons';
import styles from './ChatInput.module.css';
import { useState } from 'react';

interface ChatInputProps {
  value?: string;
  onChange?: (value: string) => void;
  onSend: (value: string) => void;
  disabled?: boolean;
}

export default function ChatInput({ value, onChange, onSend, disabled }: ChatInputProps) {
  const [isComposing, setIsComposing] = useState(false);
  const [newValue, setNewValue] = useState(value || '');
  const onValueChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setNewValue(e.target.value);
    onChange?.(e.target.value);
  }
  const onSendClick = () => {
    onSend(newValue);
    setNewValue('');
  }

  return (
    <div className={styles.inputContainer}>
      <div className={styles.toolbar}>
        <div className={styles.toolbarLeft}>
          <Button 
            type="text" 
            icon={<LinkOutlined />} 
            className={styles.toolButton}
          />
          <Button 
            type="text" 
            icon={<PictureOutlined />} 
            className={styles.toolButton}
          />
          <Button 
            type="text" 
            icon={<ScissorOutlined />} 
            className={styles.toolButton}
          />
          <Button 
            type="text" 
            icon={<PhoneOutlined />} 
            className={styles.toolButton}
          />
          <Button 
            type="text" 
            icon={<AudioOutlined />} 
            className={styles.toolButton}
          />
        </div>
       
      </div>
      <div className={styles.inputWrapper}>
        <Input.TextArea
          value={newValue}
          onChange={(e) => onValueChange(e)}
          onCompositionStart={() => setIsComposing(true)}
          onCompositionEnd={() => setIsComposing(false)}
          onPressEnter={(e) => {
            if (!e.shiftKey && !window.getSelection()?.toString() && !isComposing) {
              e.preventDefault();
              onSendClick();
            }
          }}
          placeholder="Type a message, use @ or / to select skills"
          autoSize={{ minRows: 1, maxRows: 4 }}
          className={styles.textarea}
          disabled={disabled}
        />
        <Button
          type="primary"
          icon={<SendOutlined />}
          onClick={onSendClick}
          loading={disabled}
          className={styles.sendButton}
        >
          Send
        </Button>
      </div>
    </div>
  );
}