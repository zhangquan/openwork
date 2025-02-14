import { App } from 'antd';
import InitializationFlow from './components/InitializationFlow';

export default function InitializePage() {
  return (
    <App>
      <div style={{ 
        minHeight: '100vh',
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        background: 'linear-gradient(135deg, #f5f7fa 0%, #e4e7eb 100%)'
      }}>
        <InitializationFlow />
      </div>
    </App>
  );
} 