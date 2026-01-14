import { Layout, Button } from 'antd';
import { LeftOutlined } from '@ant-design/icons';
import React from 'react';
import styles from './PageLayout.module.css';

const { Header, Content } = Layout;

interface PageLayoutProps {
  children: React.ReactNode;
  header: React.ReactNode;
  showBack?: boolean;
  onBack?: () => void;
}

export default function PageLayout({ children, header, showBack = false, onBack }: PageLayoutProps) {
  return (
    <Layout className={styles.layout}>
      <Header className={styles.header}>
        {showBack && (
          <Button 
            type="text" 
            icon={<LeftOutlined />} 
            onClick={onBack} 
            className={styles.backButton}
          />
        )}
        {header}
      </Header>
      <Content className={styles.content}>
        {children}
      </Content>
    </Layout>
  );
} 