'use client'
import { Menu, Divider } from 'antd';
import type { MenuProps } from 'antd';
import { 
  MessageOutlined,
  BookOutlined,
  AppstoreOutlined,
} from '@ant-design/icons';
import Link from 'next/link';
import styles from './ActionList.module.css';
import { usePathname } from 'next/navigation';
import RecentChats from './RecentConversations';
import BottomMenu from './BottomMenu';

type MenuItem = Required<MenuProps>['items'][number];

export default function ActionList() {
  const pathname = usePathname();
  
  const mainItems: MenuItem[] = [
    {
      key: 'new-chat',
      icon: <MessageOutlined />,
      label: <Link href="/chat/new">AI 对话</Link>,
    },
    {
      key: 'knowledge-base',
      icon: <BookOutlined />,
      label: <Link href="/documents" style={{ color: 'inherit' }}>知识库</Link>,
    },
    // {
    //   key: 'knowledge-graph',
    //   icon: <AppstoreOutlined />,
    //   label: <Link href="/graph" style={{ color: 'inherit' }}>知识图谱</Link>,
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
        />
    </div>
  );
} 