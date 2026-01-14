'use client';

import { useState } from 'react';
import { Typography, Button, Form, Input, Select } from 'antd';
import { CheckOutlined, RocketOutlined } from '@ant-design/icons';
import styles from '../styles/InitializationFlow.module.css';

const { Title, Paragraph } = Typography;
const { Option } = Select;

interface CompleteStepProps {
  onComplete: (userData: { username: string; displayName: string; theme: 'light' | 'dark' }) => void;
}

export default function CompleteStep({ onComplete }: CompleteStepProps) {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (values: { username: string; displayName: string; theme: 'light' | 'dark' }) => {
    setLoading(true);
    try {
      onComplete(values);
    } catch (error) {
      console.error('Failed to complete initialization:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.stepContent}>
      
      
      <Title level={3} style={{ marginBottom: 16 }}>Create Your Account</Title>
      
      <Paragraph style={{ marginBottom: 24 }}>
        Enter your information to get started with the application.
      </Paragraph>

      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
        initialValues={{
          theme: 'light',
          username: 'admin',
        }}
      >
        <Form.Item
          name="username"
          label="Username"
          rules={[
            { required: true, message: 'Please enter a username' },
            { min: 3, message: 'Username must be at least 3 characters' },
            { pattern: /^[a-zA-Z0-9_-]+$/, message: 'Username can only contain letters, numbers, underscores and hyphens' }
          ]}
        >
          <Input 
            placeholder="Enter a username" 
          />
        </Form.Item>
        
        {/* <Form.Item
          name="displayName"
          label="Display Name"
          rules={[
            { required: true, message: 'Please enter a display name' }
          ]}
        >
          <Input 
            placeholder="Enter your display name" 
          />
        </Form.Item> */}
        
        <Form.Item
          name="theme"
          label="Theme"
        >
          <Select>
            <Option value="light">Light</Option>
            <Option value="dark">Dark</Option>
          </Select>
        </Form.Item>

        <Form.Item style={{ marginTop: 24 }}>
          <Button 
            type="primary"
            htmlType="submit"
            loading={loading}
            icon={<RocketOutlined />}
            style={{ width: '100%' }}
          >
            Get Started
          </Button>
        </Form.Item>
      </Form>
    </div>
  );
} 