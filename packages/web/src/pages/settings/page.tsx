import SettingsLayout from './layout';
import SettingsOverview from './components/SettingsOverview';
import { Content } from 'antd/es/layout/layout';
import { Outlet, useLocation } from 'react-router-dom';

export default function SettingsPage() {
  const location = useLocation();
  const isRootSettingsPath = location.pathname === '/settings';

  return (
    <Content>
      <div style={{ maxWidth: '100%' }}>
        {isRootSettingsPath ? <SettingsOverview /> : <Outlet />}
      </div>
    </Content>
  );
} 