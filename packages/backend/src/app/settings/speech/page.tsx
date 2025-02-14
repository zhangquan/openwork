import { Layout } from 'antd';
import SettingsLayout from '../layout';
import SpeechSettings from '../components/SpeechSettings';

const { Content } = Layout;

export default async function SpeechPage() {
  return (
    <SpeechSettings />
  );
} 