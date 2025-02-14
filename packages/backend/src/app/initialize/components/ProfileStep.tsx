'use client';

import { useState, useEffect } from 'react';
import { Form, Input, Typography, theme, Button, Spin, Select, App } from 'antd';
import { UserOutlined, BulbOutlined } from '@ant-design/icons';
import { loadOrCreateInitializationSetting } from '@/app/actions/initialization';

import styles from '../styles/InitializationFlow.module.css';
import { updateUser } from '@/app/actions/user';
import { User } from '@/types/settings';

const { Text, Title } = Typography;
const { Option } = Select;

interface ProfileStepData {
  username: string;
  displayName: string;
  theme: 'light' | 'dark';
}

interface ProfileStepProps {
  onComplete: () => void;
  onBack?: () => void;
  onlyUserName?: boolean;
}

interface ProfileSettings {
  user?: {
    username?: string;
    displayName?: string;
    theme?: 'light' | 'dark';
  };
}

export default function ProfileStep({ onComplete, onBack, onlyUserName = false }: ProfileStepProps) {
  const [form] = Form.useForm();
  const { message } = App.useApp();
  const { token } = theme.useToken();
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);

  useEffect(() => {
    const loadInitialData = async () => {
      try {
        const result = await loadOrCreateInitializationSetting();
        console.log(result);
        if (result.success && result.data) {
          const user = result.data as User;
          if (user) {
            form.setFieldsValue({
              username: user.username,
              displayName: user.displayName,
              theme: user.theme || 'light'
            });
          }
        }
      } catch (error) {
        console.error('Failed to load profile data:', error);
        message.error('Failed to load profile data');
      } finally {
        setInitialLoading(false);
      }
    };

    loadInitialData();
  }, [form]);

  const handleSubmit = async (values: ProfileStepData) => {
    setLoading(true);
    try {
      const result = await updateUser(values);
      if (result.success) {
        message.success('Profile saved successfully');
        onComplete();
      } else {
        message.error(result.error || 'Failed to save profile');
      }
    } catch (error) {
      console.error('Failed to save profile:', error);
      message.error('Failed to save profile');
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) {
    return (
      <div className={styles.profileStep}>
        <div className={styles.loadingState}>
          <Spin size="large" />
          <Text>Loading profile data...</Text>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.profileStep}>
      <Title level={3} style={{ marginBottom: 24 }}>Create Your Profile</Title>
      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
      >
        <Form.Item
          name="username"
          label="Username"
          rules={[{ required: true, message: 'Please enter your username' }]}
        >
          <Input
            placeholder="Enter your username"
            size="large"
            prefix={<UserOutlined style={{ color: token.colorPrimary }} />}
            className={styles.customInput}
          />
        </Form.Item>

        {!onlyUserName && (
          <>
            <Form.Item
              name="displayName"
              label="Display Name"
              rules={[{ required: true, message: 'Please enter your display name' }]}
            >
              <Input
                placeholder="Enter your display name"
                size="large"
                prefix={<UserOutlined style={{ color: token.colorPrimary }} />}
                className={styles.customInput}
              />
            </Form.Item>

            <Form.Item
              name="theme"
              label="Theme"
              rules={[{ required: true, message: 'Please select a theme' }]}
            >
              <Select
                size="large"
                placeholder="Select your preferred theme"
                className={styles.customInput}
              >
                <Option value="light">
                  <BulbOutlined /> Light
                </Option>
                <Option value="dark">
                  <BulbOutlined /> Dark
                </Option>
              </Select>
            </Form.Item>
          </>
        )}

        <div className={styles.stepActions}>
          {onBack && (
            <Button
              size="large"
              onClick={onBack}
              className={styles.customButton}
            >
              Back
            </Button>
          )}
          <Button
            type="primary"
            size="large"
            htmlType="submit"
            loading={loading}
            className={styles.customButton}
          >
            Next
          </Button>
        </div>
      </Form>
    </div>
  );
} 