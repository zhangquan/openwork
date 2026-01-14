import { Layout, Button } from 'antd';
import { useNavigate, Outlet } from 'react-router-dom';
import { ArrowLeftOutlined } from '@ant-design/icons';
import styles from './SettingsLayout.module.css';

const { Content } = Layout;

export default function SettingsLayout() {
  const navigate = useNavigate();

  return (
    <Layout className={styles.layout}>
      <div className={styles.header}>
        <Button
          icon={<ArrowLeftOutlined />}
          type="text"
          onClick={() => navigate(-1)}
          className={styles.backButton}
        >
          Back
        </Button>
      </div>
      <Content className={styles.content}>
        <div className={styles.contentWrapper}>
          <Outlet />
        </div>
      </Content>
    </Layout>
  );
} 