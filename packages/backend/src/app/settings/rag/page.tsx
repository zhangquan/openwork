import { Layout } from 'antd';
import SettingsLayout from '../layout';
import VectorDbSettings from '../../initialize/components/RagSettingsStep';

const { Content } = Layout;

export default async function VectorDbPage() {
  return (
    <VectorDbSettings />
  );
} 