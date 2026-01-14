'use client';

import { useState, useEffect } from 'react';
import { Card } from 'antd';
import { useNavigate } from 'react-router-dom';
import styles from '../styles/InitializationFlow.module.css';
import { useInitializationStatus, useCompleteInitialization } from '@/store/initialization';

// Import only needed step component
import CompleteStep from './CompleteStep';

export default function InitializationFlow() {
  const navigate = useNavigate();
  const { initialized } = useInitializationStatus();
  const { completeInitialization } = useCompleteInitialization();

  // Redirect if already initialized
  useEffect(() => {
    if (initialized) {
      navigate('/');
    }
  }, [initialized, navigate]);

  const handleFinish = async (userData: { username: string; displayName: string; theme: 'light' | 'dark' }) => {
    try {
      // Complete initialization with user data
      await completeInitialization(userData);
      navigate('/');
    } catch (error) {
      console.error('Failed to complete initialization:', error);
    }
  };

  return (
    <div className={styles.container}>
      <Card className={styles.card} bordered={false}>
        <div className={styles.stepsContent}>
          <CompleteStep onComplete={handleFinish} />
        </div>
      </Card>
    </div>
  );
} 