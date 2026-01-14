import React from 'react';
import { Layout } from 'antd';
import { Outlet } from 'react-router-dom';
import { StyleProvider } from '@ant-design/cssinjs';
import { ConfigProvider } from 'antd';
import { App } from 'antd';
import { ThemeProvider } from '../components/contexts/ThemeContext';
import { SidebarProvider } from '../components/contexts/SidebarContext';
import AppSider from '../components/sider/AppSider';
import styles from '../pages/layout.module.css';

const { Content } = Layout;

const themeConfig = {
  // token: {
  //   colorPrimary: '#2C2C2C',
  // },
};

/**
 * MainLayout component that provides the unified left-right layout
 * with sidebar and content area. All routes will be rendered inside
 * the content area using React Router's Outlet.
 */
const MainLayout: React.FC = () => {
  return (
    <StyleProvider>
      <ConfigProvider theme={themeConfig}>
        <App>
          <ThemeProvider>
            <SidebarProvider>
              <Layout hasSider className={styles.pageContainer}>
                <AppSider />
                <Content className={styles.contentContainer}>
                  <Outlet />
                </Content>
              </Layout>
            </SidebarProvider>
          </ThemeProvider>
        </App>
      </ConfigProvider>
    </StyleProvider>
  );
};

export default MainLayout; 