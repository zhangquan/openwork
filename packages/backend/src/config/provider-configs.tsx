import {
  CloudOutlined,
  DesktopOutlined,
  ApiOutlined,
  RobotOutlined,
  GoogleOutlined,
  ApartmentOutlined,
} from '@ant-design/icons';
import { LLMProviderEnum } from '@/config/llm-config';

export const providerConfigs = {
  [LLMProviderEnum.OPENAI]: {
    label: 'OpenAI',
    icon: <CloudOutlined />,
    supported: true,
    tooltip: 'OpenAI GPT models'
  },
  [LLMProviderEnum.ALIBABA]: {
    label: 'Alibaba',
    icon: <ApartmentOutlined />,
    supported: true,
    tooltip: 'Alibaba Cloud Tongyi Qianwen'
  },
  [LLMProviderEnum.OLLAMA]: {
    label: 'Ollama',
    icon: <DesktopOutlined />,
    supported: true,
    tooltip: 'Local models powered by Ollama'
  },
  [LLMProviderEnum.ANTHROPIC]: {
    label: 'Anthropic',
    icon: <RobotOutlined />,
    supported: false,
    tooltip: 'Coming soon'
  },
  [LLMProviderEnum.GOOGLE]: {
    label: 'Google',
    icon: <GoogleOutlined />,
    supported: false,
    tooltip: 'Coming soon'
  },
  [LLMProviderEnum.MISTRAL]: {
    label: 'Mistral',
    icon: <ApiOutlined />,
    supported: false,
    tooltip: 'Coming soon'
  },
  [LLMProviderEnum.AZURE]: {
    label: 'Azure',
    icon: <CloudOutlined />,
    supported: false,
    tooltip: 'Coming soon'
  },
  [LLMProviderEnum.BAIDU]: {
    label: 'Baidu',
    icon: <ApartmentOutlined />,
    supported: false,
    tooltip: 'Coming soon'
  },
  [LLMProviderEnum.MOONSHOT]: {
    label: 'Moonshot',
    icon: <RobotOutlined />,
    supported: false,
    tooltip: 'Coming soon'
  },
  [LLMProviderEnum.DEEPSEEK]: {
    label: 'DeepSeek',
    icon: <RobotOutlined />,
    supported: false,
    tooltip: 'Coming soon'
  },
  [LLMProviderEnum.BAICHUAN]: {
    label: 'Baichuan',
    icon: <ApartmentOutlined />,
    supported: false,
    tooltip: 'Coming soon'
  }
}; 