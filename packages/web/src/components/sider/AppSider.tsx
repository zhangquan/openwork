import { Layout, Divider } from 'antd';
import { useSidebar } from '../contexts/SidebarContext';
import styles from './sider.module.css';
import Logo from './Logo';
import SidebarToggle from './SidebarToggle';
import ActionList from './ActionList';
// import RecentChats from './RecentConversations';
import RecentChats from '../ConversationList'
import BottomMenu from './BottomMenu';

const { Sider } = Layout;

export default function AppSider() {
  const { collapsed } = useSidebar();

  return (
    <Sider 
      width={300} 
      collapsedWidth={80}
      collapsed={collapsed}
      className={styles.sider} 
      theme="light"
    >
      <div className={styles.container}>
        <div className={styles.headerContainer}>
          {!collapsed && <Logo />}
          <div className={styles.sidebarRight}>
            <SidebarToggle />
          </div>
        </div>
        <Divider className={styles.divider} />
        <ActionList />
        <Divider className={styles.divider} />
        <RecentChats />
      </div>
      <BottomMenu />
    </Sider>
  );
} 