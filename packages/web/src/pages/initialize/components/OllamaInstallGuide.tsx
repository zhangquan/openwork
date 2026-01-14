import { Card, Alert, Typography, Space, Button } from 'antd';
import { DownloadOutlined } from '@ant-design/icons';
import styles from '../styles/InitializationFlow.module.css';

const { Text, Title } = Typography;

interface OllamaInstallGuideProps {
  checking: boolean;
  onCheckOllama: () => void;
}

export default function OllamaInstallGuide({ checking, onCheckOllama }: OllamaInstallGuideProps) {
  return (
    <div className={styles.installationGuide}>
      <Alert
        type="info"
        message="Ollama Installation Required"
        description="To use local models with Ollama, you'll need to install it first."
        showIcon
        style={{ marginBottom: 24, borderRadius: 8 }}
      />
      <Card className={styles.installSteps}>
        <Title level={4}>Installation Guide</Title>
        <Space direction="vertical" size="middle" style={{ width: '100%' }}>
          <div className={styles.stepItem}>
            <div className={styles.stepNumber}>1</div>
            <Text>Visit the <a href="https://ollama.ai" target="_blank" rel="noopener noreferrer">Ollama website</a></Text>
          </div>
          <div className={styles.stepItem}>
            <div className={styles.stepNumber}>2</div>
            <Text>Download and install Ollama for your system</Text>
          </div>
          <div className={styles.stepItem}>
            <div className={styles.stepNumber}>3</div>
            <Text>Click below to verify the installation</Text>
          </div>
          <Button 
            type="primary" 
            icon={<DownloadOutlined />}
            onClick={onCheckOllama} 
            loading={checking}
            size="large"
            block
          >
            Verify Installation
          </Button>
        </Space>
      </Card>
    </div>
  );
} 