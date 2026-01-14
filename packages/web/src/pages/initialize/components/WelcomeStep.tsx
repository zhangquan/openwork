import { Card, Typography, theme, Button } from 'antd';
import { RocketOutlined, SettingOutlined, UserOutlined } from '@ant-design/icons';
import styles from '../styles/InitializationFlow.module.css';

const { Text, Paragraph, Title } = Typography;

interface WelcomeStepProps {
  onComplete: (data: {}) => void;
}

export default function WelcomeStep({ onComplete }: WelcomeStepProps) {
  const { token } = theme.useToken();

  return (
    <div className={styles.welcomeStep}>
      <Title level={2} style={{ marginBottom: 24, background: `linear-gradient(120deg, ${token.colorPrimary}, ${token.colorSuccess})`, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
        Welcome to Your AI Assistant
      </Title>
      <Paragraph style={{ fontSize: 16, color: token.colorTextSecondary }}>
        Let's set up your personalized AI environment in a few simple steps.
      </Paragraph>
      <div className={styles.welcomeCards}>
        <Card className={styles.featureCard}>
          <RocketOutlined style={{ fontSize: 24, color: token.colorPrimary }} />
          <Title level={4}>Smart Chat</Title>
          <Text type="secondary">Engage in intelligent conversations</Text>
        </Card>
        <Card className={styles.featureCard}>
          <SettingOutlined style={{ fontSize: 24, color: token.colorSuccess }} />
          <Title level={4}>Custom Models</Title>
          <Text type="secondary">Choose your preferred AI models</Text>
        </Card>
        <Card className={styles.featureCard}>
          <UserOutlined style={{ fontSize: 24, color: token.colorWarning }} />
          <Title level={4}>Personal Setup</Title>
          <Text type="secondary">Tailored to your needs</Text>
        </Card>
      </div>

      <div className={styles.stepActions}>
        <Button 
          type="primary"
          size="large"
          onClick={() => onComplete({})}
          className={styles.customButton}
        >
          Get Started
        </Button>
      </div>
    </div>
  );
} 