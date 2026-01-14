import { Menu, Divider } from 'antd';
import type { MenuProps } from 'antd';
import { 
  MessageOutlined,
  BookOutlined,
  AppstoreOutlined,
  ChromeOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import styles from './ActionList.module.css';

import { useConversationStore } from '../../store/conversation';

type MenuItem = Required<MenuProps>['items'][number];

export default function ActionList() {
  const navigate = useNavigate();
  const location = useLocation();
  const pathname = location.pathname;
  const { createConversation } = useConversationStore();
  
  const handleNewChat = async () => {
    try {
      const result = await createConversation();
      if (result.success && result.data) {
        navigate(`/chat/${result.data.id}`);
      }
    } catch (error) {
      console.error('Failed to create conversation:', error);
    }
  };
  
  const mainItems: MenuItem[] = [
    {
      key: 'new-chat',
      icon: <MessageOutlined />,
      label: <a onClick={handleNewChat} style={{ color: 'inherit' }}>AI 对话</a>,
    },
    {
      key: 'knowledge-base',
      icon: <BookOutlined />,
      label: <Link to="/documents" style={{ color: 'inherit' }}>知识库</Link>,
    },
    // {
    //   key: 'knowledge-base-search',
    //   icon: <SearchOutlined />,
    //   label: <Link to="/documents/search" style={{ color: 'inherit' }}>搜索</Link>,
    // },
    // @todo 深度研究
    // {
    //   key: 'deep-research',
    //   icon: <AppstoreOutlined />,
    //   label: <Link to="/deep-research" style={{ color: 'inherit' }}>深度研究</Link>,
    // },
      // @todo 深度研究
    // {
    //   key: 'auto-browser',
    //   icon: <ChromeOutlined/>,
    //   label: <Link to="/auto-browser" style={{ color: 'inherit' }}>自动浏览器</Link>,
    // },
  ];

  const selectedKey = pathname?.startsWith('/chat/new') 
    ? 'new-chat' 
    : pathname?.startsWith('/documents')
    ? 'knowledge-base'
    : pathname?.startsWith('/graph')
    ? 'knowledge-graph'
    : '';

  return (
    <div className={styles.menuContainer}>
       <Menu
          items={mainItems}
          selectedKeys={[selectedKey]}
          mode="inline"
          inlineIndent={10}
        />
    </div>
  );
} 