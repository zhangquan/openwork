'use client';
import { Menu } from 'antd';
import type { MenuProps } from 'antd';
import {
    PlusOutlined,
    ReadOutlined,
} from '@ant-design/icons';
import Link from 'next/link';
import styles from './ActionList.module.css';
import { findOrCreateEmptyConversation } from '@/app/actions/conversation';
import { redirect, usePathname } from 'next/navigation';
import { App } from 'antd';

export default function NewChatButton() {
    const { message } = App.useApp();
    const pathname = usePathname();

    async function handleNewChat() {
        const result = await findOrCreateEmptyConversation();
        if (result.data) {
            const targetPath = `/chat/${result.data.id}`;
            
            // Check if we're already on the target conversation page
            if (pathname === targetPath) {
                message.info('You are already on a new chat page');
                return;
            }

            // Navigate to the new conversation
            redirect(targetPath);
        } else {
            message.error(result.error || 'Failed to create new chat');
        }
    }

    return (
        <div className={styles.newChatButton} onClick={handleNewChat}>
            New Chat
        </div>
    );
}