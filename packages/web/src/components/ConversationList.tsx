import React, { useEffect } from 'react';
import { useConversationStore } from '@/store/conversation';
import { Button, List, Spin, Typography, Space, Modal, Input, Empty, Tooltip } from 'antd';
import { DeleteOutlined, EditOutlined, PlusOutlined, MessageOutlined } from '@ant-design/icons';
import styles from './ConversationList.module.css';
import { useNavigate, useLocation } from 'react-router-dom';
import { useSidebar } from './contexts/SidebarContext';

const { Text, Title } = Typography;
const { confirm } = Modal;

const ConversationList: React.FC = () => {
  const {
    conversations,
    loading,
    error,
    fetchConversations,
    deleteConversation,
    updateConversation,
  } = useConversationStore();
  
  const navigate = useNavigate();
  const location = useLocation();
  const { collapsed } = useSidebar();
  
  // Extract conversation ID from URL path
  const currentConversationId = React.useMemo(() => {
    const match = location.pathname.match(/\/chat\/([^\/]+)/);
    return match ? match[1] : null;
  }, [location.pathname]);

  useEffect(() => {
    fetchConversations();
  }, []);

  const handleCreateConversation = async () => {
    // This function is not currently used as the button is commented out
  };

  const handleSelectConversation = (id: string) => {
    // Navigate to the conversation detail page
    navigate(`/chat/${id}`);
  };

  const handleDeleteConversation = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    confirm({
      title: 'Are you sure you want to delete this conversation?',
      content: 'This action cannot be undone.',
      okText: 'Yes',
      okType: 'danger',
      cancelText: 'No',
      onOk: async () => {
        await deleteConversation(id);
        // If we deleted the current conversation, navigate to home
        if (id === currentConversationId) {
          navigate('/chat');
        }
      },
    });
  };

  const handleRenameConversation = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const conversation = conversations.find(conv => conv.id === id);
    if (!conversation) return;

    Modal.confirm({
      title: 'Rename Conversation',
      content: (
        <Input 
          id="conversation-name-input"
          defaultValue={conversation.name || ''}
          placeholder="Enter a new name"
        />
      ),
      onOk: async () => {
        const input = document.getElementById('conversation-name-input') as HTMLInputElement;
        if (input && input.value) {
          await updateConversation(id, input.value);
        }
      },
    });
  };

  if (error) {
    return <Text type="danger">{error}</Text>;
  }

  return (
    <div className={styles.container}>
      <div className={`${styles.header} ${!collapsed ? styles.headerWithMargin : ''}`}>
        <div className={`${styles.titleWrapper} ${collapsed ? styles.centeredTitle : ''}`}>
          {collapsed ? (
            <Tooltip title="最近会话" placement="right">
              <MessageOutlined className={styles.titleIcon} />
            </Tooltip>
          ) : (
            <>
              <MessageOutlined className={styles.titleIcon} />
              <span className={styles.titleText}>最近会话</span>
            </>
          )}
        </div>
        {/* <Button 
          type="primary" 
          icon={<PlusOutlined />} 
          onClick={handleCreateConversation}
          loading={loading}
          size="middle"
        >
          New Chat
        </Button> */}
      </div>
      
      {!collapsed && (
        loading && !conversations.length ? (
          <div className={styles.loadingContainer}>
            <Spin />
          </div>
        ) : conversations.length === 0 ? (
          <Empty 
            image={Empty.PRESENTED_IMAGE_SIMPLE} 
            description="No conversations yet"
            className={styles.empty}
          />
        ) : (
          <List
            className={styles.list}
            dataSource={conversations}
            renderItem={(item) => (
              <List.Item
                key={item.id}
                className={`${styles.listItem} ${currentConversationId === item.id ? styles.activeItem : ''}`}
                onClick={() => handleSelectConversation(item.id)}
              >
                <div className={styles.itemContent}>
                  <div className={styles.itemText}>
                    {item.name || 'Untitled Conversation'}
                  </div>
                </div>
                <div className={styles.itemActions}>
                  <EditOutlined 
                    className={styles.actionIcon}
                    onClick={(e) => handleRenameConversation(item.id, e)} 
                  />
                  <DeleteOutlined 
                    className={styles.actionIcon}
                    onClick={(e) => handleDeleteConversation(item.id, e)} 
                  />
                </div>
              </List.Item>
            )}
          />
        )
      )}
    </div>
  );
};

export default ConversationList; 