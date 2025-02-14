import { Avatar } from 'antd';
import { RobotOutlined } from '@ant-design/icons';
import styles from './UserProfile.module.css';

export default function UserProfile() {
  return (
    <div className={styles.container}>
      <Avatar size={40} icon={<RobotOutlined />} style={{ backgroundColor: '#1890ff' }} className={styles.avatar} />
      <h3 className={styles.username}>Know.AI</h3>
    </div>
  );
} 