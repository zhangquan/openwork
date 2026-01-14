import React, { ReactNode } from 'react';
import { Layout, App, ConfigProvider, theme } from 'antd';
import { Content } from 'antd/es/layout/layout';
import { StyleProvider } from '@ant-design/cssinjs';
import { ThemeProvider } from '../components/contexts/ThemeContext';
import type { ThemeConfig } from 'antd';
import '../styles/markdown.css';
import { SidebarProvider } from '../components/contexts/SidebarContext';
import AppSider from '../components/sider/AppSider';
import styles from '../pages/layout.module.css';

const themeConfig: ThemeConfig = {
  // token: {
  //   colorPrimary: '#2C2C2C',
  // },
};

interface RootLayoutProps {
  children: ReactNode;
}

const RootLayout: React.FC<RootLayoutProps> = ({ children }) => {
  return (
    <StyleProvider>
      <ConfigProvider theme={themeConfig}>
        <App>
          <ThemeProvider>
            <SidebarProvider>
              <Layout hasSider className={styles.pageContainer}>
                <AppSider />
                <Content className={styles.contentContainer}>
                  {children}
                </Content>
              </Layout>
            </SidebarProvider>
          </ThemeProvider>
        </App>
      </ConfigProvider>
    </StyleProvider>
  );
};

export default RootLayout; 