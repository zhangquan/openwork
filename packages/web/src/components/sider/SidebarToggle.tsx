import { MenuFoldOutlined, MenuUnfoldOutlined } from '@ant-design/icons';
import { useSidebar } from '../contexts/SidebarContext';
import styles from './SidebarToggle.module.css';

export default function SidebarToggle() {
  const { collapsed, toggleCollapsed } = useSidebar();

  return (
    <div className={styles.toggleContainer} onClick={toggleCollapsed}>
      {collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
    </div>
  );
} 