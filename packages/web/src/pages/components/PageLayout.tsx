import { Layout } from 'antd';
import styles from './PageLayout.module.css';
import { ReactNode } from 'react';

const { Header, Content } = Layout;

interface PageLayoutProps {
  header: ReactNode;
  children: ReactNode;
}

export default function PageLayout({ header, children }: PageLayoutProps) {
  return (
    <Layout className={styles.layout}>
      <Layout  className={styles.header}>
        {header}
      </Layout>
      <Content className={styles.content}>
        {children}
      </Content>
    </Layout>
  );
} 