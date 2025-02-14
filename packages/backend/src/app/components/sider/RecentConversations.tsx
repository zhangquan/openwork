'use client';

import { Menu, Input, App, Dropdown } from 'antd';
import { MessageOutlined, EllipsisOutlined } from '@ant-design/icons';
import styles from './RecentConversations.module.css';
import { getConversations, updateConversation, deleteConversation } from '@/app/actions/conversation';
import type { MenuProps } from 'antd';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

interface Conversation {
  id: number;
  name: string;
  createdAt: string;
  updatedAt: string;
}

const CACHE_KEY = 'recent_conversations';

export default function RecentChats() {
  const pathname = usePathname();
  const { modal, message } = App.useApp();
  const [conversations, setConversations] = useState<Conversation[]>(() => {
    // 初始化时从localStorage读取缓存数据
    if (typeof window !== 'undefined') {
      const cached = localStorage.getItem(CACHE_KEY);
      console.log('cached', cached)
      return cached ? JSON.parse(cached) : [];
    }
    return [];
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingChat, setEditingChat] = useState<{ id: number; name: string } | null>(null);

  const activeKey = pathname?.match(/\/chat\/([^\/]+)/)?.[1] || '';
  const router = useRouter();

  useEffect(() => {
    const loadConversations = async () => {
      try {
        const result = await getConversations();
        if (result.error) {
          setError('加载会话列表失败');
        } else {
          setConversations(result.data || []);
          // 更新缓存
          localStorage.setItem(CACHE_KEY, JSON.stringify(result.data));
        }
      } catch (err) {
        setError('加载会话列表失败');
      } finally {
        setIsLoading(false);
      }
    };

    loadConversations();
  }, [pathname]);

  const handleRename = async (id: number, newName: string) => {
    if (!newName.trim()) {
      message.warning('名称不能为空');
      return;
    }

    const result = await updateConversation(id, newName);
    if (result.error) {
      message.error(result.error);
    } else {
      message.success('重命名成功');
      setEditingChat(null);
      // 更新本地状态和缓存
      const updatedConversations = conversations.map(chat =>
        chat.id === id ? { ...chat, name: newName } : chat
      );
      setConversations(updatedConversations);
      localStorage.setItem(CACHE_KEY, JSON.stringify(updatedConversations));
    }
  };

  const handleDelete = async (id: number) => {
    modal.confirm({
      title: '确认删除',
      content: '确定要删除这个会话吗？',
      okText: '确定',
      cancelText: '取消',
      onOk: async () => {
        const result = await deleteConversation(id);
        if (result.error) {
          message.error(result.error);
        } else {
          message.success('删除成功');
          // 更新本地状态和缓存
          const updatedConversations = conversations.filter(chat => chat.id !== id);
          setConversations(updatedConversations);
          localStorage.setItem(CACHE_KEY, JSON.stringify(updatedConversations));
        }
      },
    });
  };

  const showRenameModal = (chat: Conversation) => {
    modal.info({
      title: '重命名会话',
      content: (
        <Input
          defaultValue={chat.name}
          onChange={(e) => setEditingChat({ id: chat.id, name: e.target.value })}
          placeholder="请输入新的会话名称"
          autoFocus
        />
      ),
      onOk: () => editingChat && handleRename(editingChat.id, editingChat.name),
      onCancel: () => setEditingChat(null),
      okText: '确定',
      cancelText: '取消',
    });
  };

  if (isLoading) {
    return <div className={styles.loading}>加载中...</div>;
  }

  if (error) {
    return <div className={styles.error}>{error}</div>;
  }

  if (conversations.length === 0) {
    return <div className={styles.empty}>暂无最近对话</div>;
  }

  const items: MenuProps['items'] = [
    {
      key: 'recent',
      label: '最近对话',
      icon: <MessageOutlined />,
      children: conversations.map((chat) => ({
        key: chat.id,
        label: (
          <div className={styles.itemWrapper}  onClick={() => router.push(`/chat/${chat.id}`)}>
            <div
             
              className={pathname === `/chat/${chat.id}` ? styles.active : ''}
            >
              {chat.name}
            </div>
            <div className={styles.actionContainer} onClick={(e) => e.stopPropagation()}>
              <Dropdown
                menu={{
                  items: [
                    {
                      key: 'rename',
                      label: '重命名',
                      onClick: () => showRenameModal(chat),
                    },
                    {
                      key: 'delete',
                      label: '删除',
                      onClick: () => handleDelete(chat.id),
                    },
                  ]
                }}
                trigger={['click']}
                placement="bottomRight"
              >
                <EllipsisOutlined
                  className={styles.actionIcon}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                  }}
                />
              </Dropdown>
            </div>
          </div>
        ),
      })),
    },
  ];

  return (
    <div className={styles.container}>
      <Menu
       
        mode="inline"
        defaultOpenKeys={['recent']}
        items={items}
        selectedKeys={[activeKey]}
      />
    </div>
  );
} 