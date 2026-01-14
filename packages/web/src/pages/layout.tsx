import { Layout, App, ConfigProvider, theme } from 'antd';
import { Content } from 'antd/es/layout/layout';
import styles from './layout.module.css';
import { StyleProvider } from '@ant-design/cssinjs';
import { ThemeProvider } from '../components/contexts/ThemeContext';
import type { ThemeConfig } from 'antd';
import { useInitialization } from '../hooks';
import InitializationFlow from './initialize/components/InitializationFlow';
import { SWRConfig } from 'swr';
import '../styles/markdown.css';
import { SidebarProvider } from '../components/contexts/SidebarContext';
import AppSider from '../components/sider/AppSider';
import { useEffect, useState } from 'react';

const themeConfig: ThemeConfig = {
  // token: {
  //   colorPrimary: '#2C2C2C',
  // },
};

const swrConfig = {
  revalidateOnFocus: false,
  shouldRetryOnError: false
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [initialized, setInitialized] = useState(false);
  const { checkInitialization } = useInitialization();
  
  useEffect(() => {
    const init = async () => {
      const result = await checkInitialization();
      setInitialized(result.success || false);
    };
    
    init();
  }, []);

  const body = (
    <Layout hasSider className={styles.pageContainer}>
      <AppSider />
      <Content className={styles.contentContainer}>
        {children}
      </Content>
    </Layout>
  );

  return (
    <div className={styles.root}>
      <StyleProvider hashPriority="high">
        <ConfigProvider theme={themeConfig}>
          <App>
            <ThemeProvider>
              <SWRConfig value={swrConfig}>
                <SidebarProvider>
                  {initialized ? body : <InitializationFlow />}
                </SidebarProvider>
              </SWRConfig>
            </ThemeProvider>
          </App>
        </ConfigProvider>
      </StyleProvider>
    </div>
  );
}
