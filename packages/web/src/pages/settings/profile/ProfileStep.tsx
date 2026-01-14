'use client';

import { useState, useMemo, useEffect } from 'react';
import { Form, Input, Typography, theme, Button, Spin, Select, App } from 'antd';
import { UserOutlined, BulbOutlined } from '@ant-design/icons';
import { useUserStore } from '@/store/user';
import styles from './ProfileStep.module.css';
import { UserPreferences } from '@/types/user';

const { Text, Title } = Typography;
const { Option } = Select;

interface ProfileStepProps {
  onComplete: () => void;
  onBack?: () => void;
}

export default function ProfileStep({ onComplete, onBack }: ProfileStepProps) {
  const [form] = Form.useForm();
  const { message } = App.useApp();
  const { token } = theme.useToken();
  const [loading, setLoading] = useState(false);
  const [isDataLoading, setIsDataLoading] = useState(true);
  const { updateUser, user, loadCurrentUser } = useUserStore();

  // Generate CSS variables for theme tokens

  // Load user data when component mounts
  useEffect(() => {
    const loadUserData = async () => {
      setIsDataLoading(true);
      try {
        await loadCurrentUser();
        // Update form values with fetched user data
        form.setFieldsValue({
          username: user?.username || '',
          displayName: user?.displayName || '',
          theme: user?.theme || 'light'
        });
      } catch (error) {
        console.error('Failed to load user profile:', error);
        message.error('Failed to load user profile data');
      } finally {
        setIsDataLoading(false);
      }
    };

    loadUserData();
  }, [loadCurrentUser, form, message, user?.username, user?.displayName, user?.theme]);

  const handleSubmit = async (values: { username: string; displayName: string; theme: 'light' | 'dark' }) => {
    setLoading(true);
    try {
      // Update user profile with theme preference
      const result = await updateUser({
        username: values.username,
        displayName: values.displayName,
        theme: values.theme
      });
      
      if (result.success) {
        message.success('Profile updated successfully');
        // Move to next step
        onComplete();
      } else {
        message.error(result.message || 'Failed to update profile');
      }
    } catch (error) {
      console.error('Failed to save profile data:', error);
      message.error('Failed to save profile data');
    } finally {
      setLoading(false);
    }
  };

  if (isDataLoading) {
    return (
      <div className={styles.stepContent}>
        <div style={{ textAlign: 'center', padding: '40px 0' }}>
          <Spin size="large" />
          <p style={{ marginTop: 16 }}>Loading profile data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.stepContent} >
      <Title level={3} className={styles.formTitle}>Update Your Profile</Title>
      
      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
        initialValues={{
          theme: user?.theme || 'light',
          username: user?.username || '',
          displayName: user?.displayName || ''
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
            prefix={<UserOutlined />} 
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
        
        <Form.Item>
          <div className={styles.formActions}>
            {onBack && (
              <Button onClick={onBack}>
                Back
              </Button>
            )}
            <Button 
              type="primary" 
              htmlType="submit"
              loading={loading}
              className={styles.continueButton}
            >
              Save Changes
            </Button>
          </div>
        </Form.Item>
      </Form>
    </div>
  );
} 