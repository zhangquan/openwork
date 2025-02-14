import { Layout, App, ConfigProvider, Divider, theme } from 'antd';
import { Content } from 'antd/es/layout/layout';
import Sider from "antd/es/layout/Sider";
import styles from './layout.module.css';
import { AntdRegistry } from '@ant-design/nextjs-registry';
import UserProfile from './components/sider/UserProfile';
import ActionList from './components/sider/ActionList';
import RecentChats from './components/sider/RecentConversations';
import Logo from './components/sider/Logo';
import { ThemeProvider } from './contexts/ThemeContext';
import type { ThemeConfig } from 'antd';
import ThemeToggle from './components/ThemeToggle';
import { lightragClient } from '@/lib/rpc-client'
import BottomMenu from './components/sider/BottomMenu';
import { checkInitialization } from './actions/initialization';
import InitializationFlow from './initialize/components/InitializationFlow';
import { SWRConfig } from 'swr';
import { swrConfig } from '@/lib/swr-config';

const themeConfig: ThemeConfig = {
  algorithm: theme.darkAlgorithm,
  token: {
    // fontSize: 16,
    // colorPrimary: '#52c41a',
    // borderRadius: 8,
    // wireframe: false,
  },
};

// 在应用关闭时清理资源
if (process.env.NODE_ENV === 'development') {
  process.on('SIGTERM', async () => {
    await lightragClient.close()
  })
  
  process.on('SIGINT', async () => {
    await lightragClient.close()
  })
}

// 初始化提供商配置

// keep the layout is server component
export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const initializedResult = await checkInitialization();
  const body =  <Layout hasSider className={styles.pageContainer}>
  <Sider width={300} className={styles.sider} theme="light">
    <div className={styles.container}>
      <Logo />
      <Divider className={styles.divider} />
      <ActionList />
      <Divider className={styles.divider} />
      <RecentChats />
    
    </div>
    <BottomMenu />
  </Sider>
  <Content className={styles.contentContainer}>
  {children}
  </Content>
</Layout>
  return (
    <html lang="zh-CN" className={styles.html}>
      <body className={styles.body}>
        <AntdRegistry>
          <SWRConfig value={swrConfig}>
            <ConfigProvider theme={themeConfig}>
              <App>
                <ThemeProvider>
                  {initializedResult.success ? body : <InitializationFlow />}
                </ThemeProvider>
              </App>
            </ConfigProvider>
          </SWRConfig>
        </AntdRegistry>
       
      </body>
    </html>
  );
}
