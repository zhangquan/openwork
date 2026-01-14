
import { Layout, ConfigProvider, Divider } from 'antd';
import { Content } from 'antd/es/layout/layout';
import Sider from "antd/es/layout/Sider";
import styles from '../layout.module.css';
import UserProfile from '../../components/sider/UserProfile';
import ActionList from '../../components/sider/ActionList';
import RecentChats from '../../components/sider/RecentConversations';
import { useTheme } from '../../components/contexts/ThemeContext';
import ThemeToggle from './ThemeToggle';

export default function MainLayout({ children }: { children: React.ReactNode }) {
  const { themeConfig } = useTheme();
  
  return (
    <ConfigProvider theme={themeConfig}>
      <Layout hasSider className={styles.pageContainer}>
        <Sider width={280} className={styles.sider}>
          <div className={styles.container}>
            <UserProfile />
            <ThemeToggle />
            <ActionList />
            <Divider />
            <RecentChats />
          </div>
        </Sider>
        <Content className={styles.contentContainer}>
          {children}
        </Content>
      </Layout>
    </ConfigProvider>
  );
} 