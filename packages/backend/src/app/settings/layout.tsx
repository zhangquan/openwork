'use client';

import { Layout, Button } from 'antd';
import { useRouter } from 'next/navigation';
import { ArrowLeftOutlined } from '@ant-design/icons';
import styles from './SettingsLayout.module.css';

const { Content } = Layout;

interface SettingsLayoutProps {
  children: React.ReactNode;
}

export default function SettingsLayout({ children }: SettingsLayoutProps) {
  const router = useRouter();

  return (
    <Layout className={styles.layout}>
      <div className={styles.header}>
        <Button
          icon={<ArrowLeftOutlined />}
          type="text"
          onClick={() => router.back()}
          className={styles.backButton}
        >
          Back
        </Button>
      </div>
      <Content className={styles.content}>
        <div className={styles.contentWrapper}>
          {children}
        </div>
      </Content>
    </Layout>
  );
} 