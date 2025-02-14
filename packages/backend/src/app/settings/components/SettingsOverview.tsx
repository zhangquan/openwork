'use client';

import { useRouter } from 'next/navigation';
import { Card, Typography, Space, Row, Col } from 'antd';
import {
  ApiOutlined,
  DatabaseOutlined,
  AudioOutlined,
  SettingOutlined,
  UserOutlined,
} from '@ant-design/icons';
import styles from './Settings.module.css';

const { Title, Text } = Typography;

export default function SettingsOverview() {
  const router = useRouter();

  const settingCards = [
    {
      title: 'AI Providers',
      icon: <ApiOutlined />,
      description: 'Configure your AI service providers and API keys',
      link: '/settings/providers',
      color: '#1677ff',
    },
    {
      title: 'RAG Settings',
      icon: <DatabaseOutlined />,
      description: 'Configure vector database settings for RAG',
      link: '/settings/rag',
      color: '#52c41a',
    },
    {
      title: 'Speech & Voice',
      icon: <AudioOutlined />,
      description: 'Configure speech recognition and synthesis',
      link: '/settings/speech',
      color: '#722ed1',
    },
    {
      title: 'Preferences',
      icon: <UserOutlined />,
      description: 'Customize your AI assistant experience',
      link: '/settings/preferences',
      color: '#faad14',
    },
    {
      title: 'Profile',
      icon: <UserOutlined />,
      description: 'Manage your profile settings',
      link: '/settings/profile',
      color: '#13c2c2',
    }
  ];

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <Title level={2}>
          <SettingOutlined /> Settings
        </Title>
        <Text type="secondary">
          Customize your AI assistant experience
        </Text>
      </div>

      <Row gutter={[24, 24]}>
        {settingCards.map((card, index) => (
          <Col key={index} xs={24} sm={12} md={8}>
            <Card
              hoverable
              className={styles.card}
              onClick={() => router.push(card.link)}
            >
              <div className={styles.cardIcon} style={{ color: card.color }}>
                {card.icon}
              </div>
              <Title level={4} className={styles.cardTitle}>
                {card.title}
              </Title>
              <Text type="secondary" className={styles.cardDescription}>
                {card.description}
              </Text>
            </Card>
          </Col>
        ))}
      </Row>
    </div>
  );
} 