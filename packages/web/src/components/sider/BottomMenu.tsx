'use client'
import { Divider, Menu } from 'antd';
import type { MenuProps } from 'antd';
import { 
  TeamOutlined,
  ApiOutlined,
  CloudServerOutlined,
  SettingOutlined,
  BookOutlined,
} from '@ant-design/icons';
import styles from './BottomMenu.module.css';
import layoutStyles from '../../pages/layout.module.css';
import { Link } from 'react-router-dom';
type MenuItem = Required<MenuProps>['items'][number];

export default function BottomMenu() {
  const pathname = typeof window !== 'undefined' ? window.location.pathname : '';
  
  const bottomItems: MenuItem[] = [
    // {
    //   key: 'team-space',
    //   icon: <TeamOutlined />,
    //   label: <Link href="/team" style={{ color: 'inherit' }}>团队</Link>,
    // },
   
    
    {
      key: 'settings',
      icon: <SettingOutlined />,
      label: <Link   to="/settings" style={{ color: 'inherit' }}>设置</Link>,
    },
  ];

  const selectedKey = pathname?.startsWith('/team')
    ? 'team-space'
    : pathname?.startsWith('/api')
    ? 'api-access'
    : pathname?.startsWith('/models')
    ? 'model-hub'
    : pathname?.startsWith('/settings')
    ? 'settings'
    : '';

  return (
    <div className={styles.bottomMenuContainer}>
      <Divider className={layoutStyles.divider} />
      <Menu
        items={bottomItems}
        selectedKeys={[selectedKey]}
        inlineIndent={10}
        className={styles.bottomMenu}
      />
    </div>
  );
} 