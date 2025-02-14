'use client'
import { Menu } from 'antd';
import type { MenuProps } from 'antd';
import { 
  TeamOutlined,
  ApiOutlined,
  CloudServerOutlined,
  SettingOutlined,
} from '@ant-design/icons';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import styles from './BottomMenu.module.css';

type MenuItem = Required<MenuProps>['items'][number];

export default function BottomMenu() {
  const pathname = usePathname();
  
  const bottomItems: MenuItem[] = [
    {
      key: 'team-space',
      icon: <TeamOutlined />,
      label: <Link href="/team" style={{ color: 'inherit' }}>团队</Link>,
    },
    
    {
      key: 'settings',
      icon: <SettingOutlined />,
      label: <Link href="/settings" style={{ color: 'inherit' }}>设置</Link>,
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
      <Menu
        items={bottomItems}
        selectedKeys={[selectedKey]}
        mode="horizontal"
        className={styles.bottomMenu}
      />
    </div>
  );
} 