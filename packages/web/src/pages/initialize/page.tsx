import { App, Typography } from 'antd';
import InitializationFlow from './components/InitializationFlow';

const { Title } = Typography;

export default function InitializePage() {
  return (
    <App>
      <div style={{ 
        minHeight: '100vh',
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        background: 'linear-gradient(135deg, #f5f7fa 0%, #e4e7eb 100%)'
      }}>
        <Title level={2} style={{ marginBottom: '24px', textAlign: 'center' }}>
          Welcome to Knowly
        </Title>
        <InitializationFlow />
      </div>
    </App>
  );
} 