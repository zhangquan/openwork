import SettingsLayout from './layout';
import SettingsOverview from './components/SettingsOverview';
import { Content } from 'antd/es/layout/layout';

export default async function SettingsPage() {
  return (
    <Content>
      <div style={{ maxWidth: '100%' }}>
        <SettingsOverview />
      </div>
    </Content>
  );
} 