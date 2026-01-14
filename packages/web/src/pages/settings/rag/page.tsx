import { Layout } from 'antd';
import SettingsLayout from '../layout';
import VectorDbSettings from './RagSettingsStep';
import { message } from 'antd';
import { useNavigate } from 'react-router-dom';

const { Content } = Layout;

export default function VectorDbPage() {
  
   const navigate = useNavigate();;

  const handleComplete = () => {
    message.success('RAG settings saved successfully');
    setTimeout(() => {
      navigate('/settings');
    }, 1000); // Wait for 1 second to show the message before redirecting
  };

  return (
    <VectorDbSettings 
      hideBackButton={true}
      submitButtonText="Submit"
      onComplete={handleComplete}
    />
  );
} 