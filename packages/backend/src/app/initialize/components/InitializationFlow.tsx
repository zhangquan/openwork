'use client';

import { useState, useEffect } from 'react';
import { Steps, Card } from 'antd';
import { UserOutlined, SettingOutlined, CheckOutlined, DownloadOutlined, RocketOutlined } from '@ant-design/icons';
import { useRouter, useSearchParams } from 'next/navigation';
import styles from '../styles/InitializationFlow.module.css';

// Import all step components
import WelcomeStep from './WelcomeStep';
import ProfileStep from './ProfileStep';
import ProviderStep from './ProviderStep';
import RagSettingsStep from './RagSettingsStep';
import PreferencesStep from './PreferencesStep';
import CompleteStep from './CompleteStep';

const { Step } = Steps;

const STEP_NAMES = ['welcome', 'profile', 'provider', 'rag', 'preferences', 'complete'];

export default function InitializationFlow() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [currentStep, setCurrentStep] = useState(0);

  // Initialize step from URL on mount
  useEffect(() => {
    const step = searchParams.get('step');
    if (step) {
      const stepIndex = STEP_NAMES.indexOf(step);
      if (stepIndex !== -1) {
        setCurrentStep(stepIndex);
      }
    }
  }, [searchParams]);

  const updateUrlWithStep = (stepIndex: number) => {
    const url = new URL(window.location.href);
    url.searchParams.set('step', STEP_NAMES[stepIndex]);
    router.replace(url.pathname + url.search);
  };

  const handleNext = () => {
    const nextStep = currentStep + 1;
    setCurrentStep(nextStep);
    updateUrlWithStep(nextStep);
  };

  const handleBack = () => {
    const prevStep = currentStep - 1;
    setCurrentStep(prevStep);
    updateUrlWithStep(prevStep);
  };

  const handleFinish = () => {
    router.push('/');
  };

  const steps = [
    {
      title: 'Welcome',
      icon: <RocketOutlined />,
      content: <WelcomeStep onComplete={handleNext} />
    },
    {
      title: 'Profile',
      icon: <UserOutlined />,
      content: <ProfileStep 
        onlyUserName={true}
        onComplete={handleNext}
        onBack={handleBack}
      />
    },
    {
      title: 'AI Provider',
      icon: <DownloadOutlined />,
      content: <ProviderStep
        onComplete={handleNext}
        onBack={handleBack}
      />
    },
    {
      title: 'RAG Settings',
      icon: <SettingOutlined />,
      content: <RagSettingsStep 
        onComplete={handleNext}
        onBack={handleBack}
      />
    },
    {
      title: 'Preferences',
      icon: <SettingOutlined />,
      content: <PreferencesStep 
        onComplete={handleNext}
        onBack={handleBack}
      />
    },
    {
      title: 'Complete',
      icon: <CheckOutlined />,
      content: <CompleteStep onComplete={handleFinish} />
    }
  ];

  return (
    <div className={styles.container}>
      <Card className={styles.card} bordered={false}>
        <Steps current={currentStep} className={styles.customSteps}>
          {steps.map(item => (
            <Step key={item.title} title={item.title} icon={item.icon} />
          ))}
        </Steps>
        
        <div className={styles.stepsContent}>
          {steps[currentStep].content}
        </div>
      </Card>
    </div>
  );
} 