import { Layout } from 'antd';
import SettingsLayout from '../layout';
import PreferencesStep from '../../initialize/components/PreferencesStep';

const { Content } = Layout;

export default async function VectorDbPage() {
  return (
    <PreferencesStep />
  );
} 