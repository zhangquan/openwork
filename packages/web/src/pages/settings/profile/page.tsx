import { Layout, message } from 'antd';
import ProfileStep from './ProfileStep';
import { useNavigate } from 'react-router-dom';

const { Content } = Layout;

export default function ProfilePage() {
  const navigate = useNavigate();
  
  const handleComplete = () => {
    message.success('Profile updated successfully');
    navigate('/settings');
  };
  
  const handleBack = () => {
    navigate('/settings');
  };
  
  return (
    <ProfileStep 
      onComplete={handleComplete} 
      onBack={handleBack} 
    />
  );
} 