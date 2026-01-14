'use client';

import { Input, Button, Switch, Space, Tooltip, Radio, Dropdown, Menu, Badge } from 'antd';
import type { MenuProps, DropdownProps } from 'antd';
import {
  SendOutlined,
  LinkOutlined,
  PictureOutlined,
  ScissorOutlined,
  PhoneOutlined,
  AudioOutlined,
  DatabaseOutlined,
  ToolOutlined,
  RobotOutlined,
  ApiOutlined,
  MoreOutlined,
  FileTextOutlined,
  GlobalOutlined,
  SearchOutlined,
  GoogleOutlined,
  BaiduOutlined,
  DownOutlined,
  FireOutlined,
  CheckOutlined,
  BookOutlined,
  HistoryOutlined,
  StopOutlined,
  CloseOutlined,
  AppstoreOutlined
} from '@ant-design/icons';
import styles from './ChatInput.module.css';
import { useState, useEffect, useCallback } from 'react';
import { ChatConfig, AgentType, WebSearch, Crawl } from '@/types/conversation';
import ProviderModelSelect from './ProviderModelSelect';
import { useProviderStore } from '@/store/provider';

interface ChatInputProps {
  value?: string;
  onChange?: (value: string) => void;
  onSend: (value: string) => void;
  disabled?: boolean;
  onConfigChange?: (config: ChatConfig) => void;
  config?: ChatConfig;
  onCancel?: () => void;
}

const defaultConfig: Required<ChatConfig> = {
  agent: AgentType.CHAT,
  voiceChat: false,
  audioTranscribe: false,
  tools: {
    knowledge: true,
    memory: true,
    webSearch: WebSearch.GOOGLE_SEARCH,
    newspaper: true,
    crawl: Crawl.CRAWL4AI
  },
  modelConfig: {
    modelId: '',
    num_ctx: 4096,
    temperature: 0.7,
    top_p: 0.9,
    top_k: 40,
    max_tokens: 2048,
    presence_penalty: 0,
    frequency_penalty: 0,
    functionCalling: false,
    responseStructure: false,
    reasoning: false,
    multimodal: false
  }
};

export default function ChatInput({ value, onChange, onSend, disabled, onConfigChange, config, onCancel }: ChatInputProps) {
  const [isComposing, setIsComposing] = useState(false);
  const [newValue, setNewValue] = useState(value || '');
  const getProviders = useProviderStore(state => state.getProviders);
  const [localConfig, setLocalConfig] = useState<Required<ChatConfig>>({
    agent: config?.agent ?? defaultConfig.agent,
    voiceChat: config?.voiceChat ?? defaultConfig.voiceChat,
    audioTranscribe: config?.audioTranscribe ?? defaultConfig.audioTranscribe,
    tools: {
      knowledge: config?.tools?.knowledge ?? defaultConfig.tools.knowledge,
      memory: config?.tools?.memory ?? defaultConfig.tools.memory,
      webSearch: config?.tools?.webSearch ?? defaultConfig.tools.webSearch,
      newspaper: config?.tools?.newspaper ?? defaultConfig.tools.newspaper,
      crawl: config?.tools?.crawl ?? defaultConfig.tools.crawl
    },
    modelConfig: {
      modelId: config?.modelConfig?.modelId ?? defaultConfig.modelConfig.modelId,
      num_ctx: config?.modelConfig?.num_ctx ?? defaultConfig.modelConfig.num_ctx,
      temperature: config?.modelConfig?.temperature ?? defaultConfig.modelConfig.temperature,
      top_p: config?.modelConfig?.top_p ?? defaultConfig.modelConfig.top_p,
      top_k: config?.modelConfig?.top_k ?? defaultConfig.modelConfig.top_k,
      max_tokens: config?.modelConfig?.max_tokens ?? defaultConfig.modelConfig.max_tokens,
      presence_penalty: config?.modelConfig?.presence_penalty ?? defaultConfig.modelConfig.presence_penalty,
      frequency_penalty: config?.modelConfig?.frequency_penalty ?? defaultConfig.modelConfig.frequency_penalty,
      functionCalling: config?.modelConfig?.functionCalling ?? defaultConfig.modelConfig.functionCalling,
      responseStructure: config?.modelConfig?.responseStructure ?? defaultConfig.modelConfig.responseStructure,
      reasoning: config?.modelConfig?.reasoning ?? defaultConfig.modelConfig.reasoning,
      multimodal: config?.modelConfig?.multimodal ?? defaultConfig.modelConfig.multimodal
    }
  });
  const [showToolsPanel, setShowToolsPanel] = useState(false);

  // Load config from localStorage on component mount
  useEffect(() => {
    const savedConfig = loadConfigFromLocalStorage();
    if (savedConfig) {
      // If there's a saved config, use it as the initial state
      setLocalConfig(prevConfig => ({
        ...prevConfig,
        ...savedConfig,
        tools: {
          ...prevConfig.tools,
          ...(savedConfig.tools || {})
        },
        modelConfig: {
          ...prevConfig.modelConfig,
          ...(savedConfig.modelConfig || {})
        }
      }));

      // Also notify parent component about the loaded config
      onConfigChange?.(savedConfig);
    }

    // Initialize providers
    const initProviders = async () => {
      try {
        await getProviders();
      } catch (error) {
        console.error('Failed to load providers:', error);
      }
    };

    initProviders();
  }, [getProviders, onConfigChange]);

  useEffect(() => {
    if (config) {
      setLocalConfig({
        agent: config.agent ?? defaultConfig.agent,
        voiceChat: config.voiceChat ?? defaultConfig.voiceChat,
        audioTranscribe: config.audioTranscribe ?? defaultConfig.audioTranscribe,
        tools: {
          knowledge: config.tools?.knowledge ?? defaultConfig.tools.knowledge,
          memory: config.tools?.memory ?? defaultConfig.tools.memory,
          webSearch: config.tools?.webSearch ?? defaultConfig.tools.webSearch,
          newspaper: config.tools?.newspaper ?? defaultConfig.tools.newspaper,
          crawl: config.tools?.crawl ?? defaultConfig.tools.crawl
        },
        modelConfig: {
          modelId: config.modelConfig?.modelId ?? defaultConfig.modelConfig.modelId,
          num_ctx: config.modelConfig?.num_ctx ?? defaultConfig.modelConfig.num_ctx,
          temperature: config.modelConfig?.temperature ?? defaultConfig.modelConfig.temperature,
          top_p: config.modelConfig?.top_p ?? defaultConfig.modelConfig.top_p,
          top_k: config.modelConfig?.top_k ?? defaultConfig.modelConfig.top_k,
          max_tokens: config.modelConfig?.max_tokens ?? defaultConfig.modelConfig.max_tokens,
          presence_penalty: config.modelConfig?.presence_penalty ?? defaultConfig.modelConfig.presence_penalty,
          frequency_penalty: config.modelConfig?.frequency_penalty ?? defaultConfig.modelConfig.frequency_penalty,
          functionCalling: config.modelConfig?.functionCalling ?? defaultConfig.modelConfig.functionCalling,
          responseStructure: config.modelConfig?.responseStructure ?? defaultConfig.modelConfig.responseStructure,
          reasoning: config.modelConfig?.reasoning ?? defaultConfig.modelConfig.reasoning,
          multimodal: config.modelConfig?.multimodal ?? defaultConfig.modelConfig.multimodal
        }
      });
    }
  }, [config]);

  // Save and load config from localStorage
  const saveConfigToLocalStorage = (config: Partial<ChatConfig>) => {
    if (typeof window !== 'undefined') {
      const updatedConfig = {
        ...localConfig,
        ...config,
        tools: {
          ...localConfig.tools,
          ...(config.tools || {})
        },
        modelConfig: {
          ...localConfig.modelConfig,
          ...(config.modelConfig || {})
        }
      };

      try {
        localStorage.setItem('chatConfig', JSON.stringify(updatedConfig));
      } catch (error) {
        console.error('Failed to save config to localStorage:', error);
      }
    }
  };

  const loadConfigFromLocalStorage = (): Partial<ChatConfig> | null => {
    if (typeof window !== 'undefined') {
      try {
        const savedConfig = localStorage.getItem('chatConfig');
        if (savedConfig) {
          return JSON.parse(savedConfig);
        }
      } catch (error) {
        console.error('Failed to load config from localStorage:', error);
      }
    }
    return null;
  };

  const onValueChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setNewValue(e.target.value);
    onChange?.(e.target.value);
  }

  const onSendClick = () => {
    onSend(newValue);
    setNewValue('');
  }

  const handleConfigChange = (newConfig: Partial<ChatConfig>) => {
    const updatedConfig = {
      ...localConfig,
      ...newConfig,
      tools: {
        ...localConfig.tools,
        ...(newConfig.tools || {})
      },
      modelConfig: {
        ...localConfig.modelConfig,
        ...(newConfig.modelConfig || {})
      }
    };

    setLocalConfig(updatedConfig);
    onConfigChange?.(updatedConfig);

    // Save to localStorage
    saveConfigToLocalStorage(newConfig);
  }

  const handleToolToggle = (toolKey: keyof Required<ChatConfig>['tools']) => {
    if (toolKey === 'webSearch' || toolKey === 'crawl') {
      // These are handled separately
      return;
    }

    const updatedTools = {
      ...localConfig.tools,
      [toolKey]: !localConfig.tools[toolKey]
    };
    handleConfigChange({ tools: updatedTools });
  }

  const handleWebSearchToggle = (searchType: WebSearch) => {
    // Toggle the web search type - if it's the same as current, clear it, otherwise set it
    const updatedTools = {
      ...localConfig.tools,
      webSearch: localConfig.tools.webSearch === searchType ? undefined : searchType
    };

    handleConfigChange({ tools: updatedTools });
  }

  const handleCrawlToggle = (crawlType: Crawl) => {
    const updatedTools = {
      ...localConfig.tools,
      crawl: localConfig.tools.crawl === crawlType ? undefined : crawlType
    };

    handleConfigChange({ tools: updatedTools });
  }

  const handleAgentTypeChange = (agent: AgentType) => {
    // Set appropriate tools based on the selected mode
    let updatedTools = { ...localConfig.tools };

    if (agent === AgentType.CHAT) {
      // In Chat mode, disable all tools
      updatedTools = {
        knowledge: false,
        memory: false,
        webSearch: undefined,
        newspaper: false,
        crawl: undefined
      };
    } else if (agent === AgentType.RAG) {
      // In RAG mode, enable only knowledge base and memory
      updatedTools = {
        knowledge: true,
        memory: true,
        webSearch: undefined,
        newspaper: false,
        crawl: undefined
      };
    } else if (agent === AgentType.AGENT) {
      // In Agent mode, enable all tools
      updatedTools = {
        knowledge: true,
        memory: true,
        webSearch: WebSearch.GOOGLE_SEARCH,
        newspaper: true,
        crawl: Crawl.CRAWL4AI
      };
    }

    const updatedConfig = {
      agent,
      tools: updatedTools
    };

    // Save to localStorage
    saveConfigToLocalStorage(updatedConfig);

    handleConfigChange(updatedConfig);
  };

  const moreToolsItems: MenuProps['items'] = [
    {
      key: 'audioTranscribe',
      label: (
        <Button
          type={localConfig.audioTranscribe ? "text" : "text"}
          icon={<AudioOutlined />}
          onClick={() => handleConfigChange({ audioTranscribe: !localConfig.audioTranscribe })}
          className={styles.menuButton}
        >
          Audio Transcription {localConfig.audioTranscribe ? '✓' : ''}
        </Button>
      ),
    }
  ];

  // Close tools panel when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      const toolsPanel = document.querySelector(`.${styles.toolsPanel}`);
      const toolsButton = document.querySelector(`.${styles.toolsButton}`);
      
      if (
        showToolsPanel && 
        toolsPanel && 
        toolsButton && 
        !toolsPanel.contains(target) && 
        !toolsButton.contains(target)
      ) {
        setShowToolsPanel(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showToolsPanel]);

  // Custom icon for DuckDuckGo
  const DuckDuckGoIcon = () => (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor">
      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm-4-9h8v2H8v-2z" />
    </svg>
  );

  // Custom icon for Crawl4AI
  const Crawl4AIIcon = () => (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor">
      <path d="M16.36 14c.08-.66.14-1.32.14-2 0-.68-.06-1.34-.14-2h3.38c.16.64.26 1.31.26 2s-.1 1.36-.26 2h-3.38zm-4.5 6.99h2.28c1.38-1.37 2.39-3.08 2.92-5h-2.93c-.34 1.88-1.15 3.63-2.27 5zm-3.76 0h2.28c1.12-1.37 1.92-3.12 2.26-5H9.45c-.54 1.92-1.54 3.63-2.93 5zM4.26 14c-.16-.64-.26-1.31-.26-2s.1-1.36.26-2h3.38c-.08.66-.14 1.32-.14 2 0 .68.06 1.34.14 2H4.26zM9.45 8h2.91c-.34-1.88-1.14-3.63-2.26-5H7.82c1.39 1.37 2.4 3.08 2.93 5zm5.29 0h2.93c-.53-1.92-1.54-3.63-2.92-5h-2.28c1.12 1.37 1.93 3.12 2.27 5zM12 4.03c1.62 0 3.06.83 3.89 2.07H8.11c.83-1.24 2.27-2.07 3.89-2.07zM4 12c0-4.41 3.59-8 8-8s8 3.59 8 8-3.59 8-8 8-8-3.59-8-8z" />
    </svg>
  );

  // Get icon for agent type
  const getAgentTypeIcon = () => {
    switch (localConfig.agent) {
      case AgentType.CHAT:
        return <RobotOutlined />;
      case AgentType.RAG:
        return <DatabaseOutlined />;
      case AgentType.AGENT:
        return <ApiOutlined />;
      default:
        return <RobotOutlined />;
    }
  };

  // Get name for agent type
  const getAgentTypeName = () => {
    switch (localConfig.agent) {
      case AgentType.CHAT:
        return 'Chat';
      case AgentType.RAG:
        return 'RAG';
      case AgentType.AGENT:
        return 'Agent';
      default:
        return 'Chat';
    }
  };

  // Agent type dropdown menu items
  const agentTypeItems: MenuProps['items'] = [
    {
      key: AgentType.CHAT,
      label: (
        <div className={styles.toolDropdownItem}>
          <span className={styles.toolDropdownItemIcon}><RobotOutlined /></span>
          <span>Chat</span>
          {localConfig.agent === AgentType.CHAT && (
            <CheckOutlined style={{ marginLeft: 'auto' }} />
          )}
        </div>
      ),
      className: localConfig.agent === AgentType.CHAT ? styles.toolDropdownItemSelected : '',
    },
    {
      key: AgentType.RAG,
      label: (
        <div className={styles.toolDropdownItem}>
          <span className={styles.toolDropdownItemIcon}><DatabaseOutlined /></span>
          <span>RAG</span>
          {localConfig.agent === AgentType.RAG && (
            <CheckOutlined style={{ marginLeft: 'auto' }} />
          )}
        </div>
      ),
      className: localConfig.agent === AgentType.RAG ? styles.toolDropdownItemSelected : '',
    },
    {
      key: AgentType.AGENT,
      label: (
        <div className={styles.toolDropdownItem}>
          <span className={styles.toolDropdownItemIcon}><ApiOutlined /></span>
          <span>Agent</span>
          {localConfig.agent === AgentType.AGENT && (
            <CheckOutlined style={{ marginLeft: 'auto' }} />
          )}
        </div>
      ),
      className: localConfig.agent === AgentType.AGENT ? styles.toolDropdownItemSelected : '',
    },
  ];

  // Handle agent type menu click
  const handleAgentTypeMenuClick = ({ key }: { key: string }) => {
    handleAgentTypeChange(key as AgentType);
  };

  const handleModelChange = (providerModelId: string) => {
    // Update the model ID in the config
    handleConfigChange({
      modelConfig: {
        ...localConfig.modelConfig,
        modelId: providerModelId
      }
    });
  };

  // Get count of active tools
  const getActiveToolsCount = () => {
    let count = 0;
    if (localConfig.tools.knowledge) count++;
    if (localConfig.tools.memory) count++;
    if (localConfig.tools.webSearch) count++;
    if (localConfig.tools.newspaper) count++;
    if (localConfig.tools.crawl) count++;
    return count;
  };

  // Toggle tools panel
  const toggleToolsPanel = () => {
    setShowToolsPanel(!showToolsPanel);
  };

  // Render tools panel
  const renderToolsPanel = () => {
    if (!showToolsPanel) return null;

    return (
      <div className={styles.toolsPanel}>
        <div className={styles.toolsPanelTitle}>
          <span>Agent Tools</span>
          <Button 
            type="text" 
            icon={<CloseOutlined />} 
            size="small" 
            onClick={() => setShowToolsPanel(false)}
          />
        </div>
        <div className={styles.toolsGridContainer}>
          <div className={styles.toolsGrid}>
            {/* Knowledge Base Tool */}
            <div 
              className={`${styles.toolItem} ${localConfig.tools.knowledge ? styles.toolItemActive : ''}`}
              onClick={() => handleToolToggle('knowledge')}
            >
              <BookOutlined className={styles.toolItemIcon} />
              <div className={styles.toolItemContent}>
                <div className={styles.toolItemTitle}>Knowledge Base</div>
                <div className={styles.toolItemDescription}>
                  Access information from your organization's knowledge base to provide accurate answers
                </div>
              </div>
            </div>

            {/* Memory Tool */}
            <div 
              className={`${styles.toolItem} ${localConfig.tools.memory ? styles.toolItemActive : ''}`}
              onClick={() => handleToolToggle('memory')}
            >
              <HistoryOutlined className={styles.toolItemIcon} />
              <div className={styles.toolItemContent}>
                <div className={styles.toolItemTitle}>Conversation Memory</div>
                <div className={styles.toolItemDescription}>
                  Remember previous conversations to provide context-aware responses
                </div>
              </div>
            </div>

            {/* News Reader Tool */}
            <div 
              className={`${styles.toolItem} ${localConfig.tools.newspaper ? styles.toolItemActive : ''}`}
              onClick={() => handleToolToggle('newspaper')}
            >
              <FileTextOutlined className={styles.toolItemIcon} />
              <div className={styles.toolItemContent}>
                <div className={styles.toolItemTitle}>News Reader</div>
                <div className={styles.toolItemDescription}>
                  Access current news articles and stay updated with the latest information
                </div>
              </div>
            </div>

            {/* Google Search Tool */}
            <div 
              className={`${styles.toolItem} ${localConfig.tools.webSearch === WebSearch.GOOGLE_SEARCH ? styles.toolItemActive : ''}`}
              onClick={() => handleWebSearchToggle(WebSearch.GOOGLE_SEARCH)}
            >
              <GoogleOutlined className={styles.toolItemIcon} />
              <div className={styles.toolItemContent}>
                <div className={styles.toolItemTitle}>Google Search</div>
                <div className={styles.toolItemDescription}>
                  Search the web using Google to find up-to-date information
                </div>
              </div>
            </div>

            {/* Baidu Search Tool */}
            <div 
              className={`${styles.toolItem} ${localConfig.tools.webSearch === WebSearch.BAIDU_SEARCH ? styles.toolItemActive : ''}`}
              onClick={() => handleWebSearchToggle(WebSearch.BAIDU_SEARCH)}
            >
              <BaiduOutlined className={styles.toolItemIcon} />
              <div className={styles.toolItemContent}>
                <div className={styles.toolItemTitle}>Baidu Search</div>
                <div className={styles.toolItemDescription}>
                  Search the web using Baidu to find information in Chinese and global content
                </div>
              </div>
            </div>

            {/* DuckDuckGo Search Tool */}
            <div 
              className={`${styles.toolItem} ${localConfig.tools.webSearch === WebSearch.DUCKDUCKGO ? styles.toolItemActive : ''}`}
              onClick={() => handleWebSearchToggle(WebSearch.DUCKDUCKGO)}
            >
              <span className={styles.toolItemIcon}><DuckDuckGoIcon /></span>
              <div className={styles.toolItemContent}>
                <div className={styles.toolItemTitle}>DuckDuckGo Search</div>
                <div className={styles.toolItemDescription}>
                  Search the web with enhanced privacy using DuckDuckGo
                </div>
              </div>
            </div>

            {/* Crawl4AI Tool */}
            <div 
              className={`${styles.toolItem} ${localConfig.tools.crawl === Crawl.CRAWL4AI ? styles.toolItemActive : ''}`}
              onClick={() => handleCrawlToggle(Crawl.CRAWL4AI)}
            >
              <span className={styles.toolItemIcon}><Crawl4AIIcon /></span>
              <div className={styles.toolItemContent}>
                <div className={styles.toolItemTitle}>Crawl4AI Web Crawler</div>
                <div className={styles.toolItemDescription}>
                  Crawl and extract information from specific websites for detailed analysis
                </div>
              </div>
            </div>

            {/* FireCrawl Tool */}
            <div 
              className={`${styles.toolItem} ${localConfig.tools.crawl === Crawl.FIRECRAWL ? styles.toolItemActive : ''}`}
              onClick={() => handleCrawlToggle(Crawl.FIRECRAWL)}
            >
              <FireOutlined className={styles.toolItemIcon} />
              <div className={styles.toolItemContent}>
                <div className={styles.toolItemTitle}>FireCrawl Web Crawler</div>
                <div className={styles.toolItemDescription}>
                  Fast web crawler for extracting data from multiple pages simultaneously
                </div>
              </div>
            </div>
            
            {/* Example additional tools to demonstrate scrolling */}
            <div className={styles.toolItem}>
              <LinkOutlined className={styles.toolItemIcon} />
              <div className={styles.toolItemContent}>
                <div className={styles.toolItemTitle}>URL Analyzer</div>
                <div className={styles.toolItemDescription}>
                  Analyze and extract key information from URLs and web pages
                </div>
              </div>
            </div>
            
            <div className={styles.toolItem}>
              <PictureOutlined className={styles.toolItemIcon} />
              <div className={styles.toolItemContent}>
                <div className={styles.toolItemTitle}>Image Analysis</div>
                <div className={styles.toolItemDescription}>
                  Analyze and extract information from images using computer vision
                </div>
              </div>
            </div>
            
            <div className={styles.toolItem}>
              <ScissorOutlined className={styles.toolItemIcon} />
              <div className={styles.toolItemContent}>
                <div className={styles.toolItemTitle}>Content Extractor</div>
                <div className={styles.toolItemDescription}>
                  Extract specific content from documents and web pages
                </div>
              </div>
            </div>
          </div>
          <div className={styles.toolsGridFade}></div>
        </div>
      </div>
    );
  };

  return (
    <div className={styles.inputContainer}>
      <div className={styles.toolbar}>
        <div className={styles.toolbarLeft}>

        </div>
      </div>

      <div className={styles.inputWrapper}>
        <div className={styles.inputToolbar}>
          {/* Agent Type Dropdown */}
          <Dropdown
            menu={{
              items: agentTypeItems,
              onClick: handleAgentTypeMenuClick,
              selectedKeys: [localConfig.agent]
            }}
            trigger={['click']}
            placement="top"
            overlayClassName={styles.toolDropdownMenu}
          >
            <Button
              type="text"
              className={styles.modeDropdownButton}
            >
              {getAgentTypeIcon()} {getAgentTypeName()} <DownOutlined />
            </Button>
          </Dropdown>

          {/* Tools Button - Only show for RAG and Agent modes */}
          {(localConfig.agent === AgentType.RAG || localConfig.agent === AgentType.AGENT) && (
            <div style={{ position: 'relative' }}>
              <Tooltip title="Configure Agent Tools" placement="top">
                <Button
                  type="text"
                  className={`${styles.toolsButton} ${showToolsPanel ? styles.toolsButtonActive : ''}`}
                  onClick={toggleToolsPanel}
                >
                  <AppstoreOutlined /> Tools
                  {getActiveToolsCount() > 0 && (
                    <span className={styles.toolsButtonBadge}>{getActiveToolsCount()}</span>
                  )}
                </Button>
              </Tooltip>
              {renderToolsPanel()}
            </div>
          )}
        </div>

        <div className={styles.inputContent}>
          <div className={styles.inputContentTop}>
            <Input.TextArea
              value={newValue}
              onChange={onValueChange}
              placeholder="Type a message..."
              autoSize={{ minRows: 3, maxRows: 10 }}
              onCompositionStart={() => setIsComposing(true)}
              onCompositionEnd={() => setIsComposing(false)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && !isComposing && !disabled) {
                  e.preventDefault();
                  onSendClick();
                }
              }}
              disabled={disabled}
              className={styles.textarea}
            />
          </div>
          <div className={styles.inputContentBottom}>
            <div className={styles.leftButtons}>
              <div className={styles.modelSelectContainer}>
                <ProviderModelSelect
                  provideModelId={localConfig.modelConfig.modelId}
                  onModelChange={handleModelChange}
                  disabled={disabled}
                  type="llm"
                />
              </div>
              
            </div>
            <div className={styles.rightButtons}>
              <Tooltip title="Voice Chat">
                <Button
                  type={localConfig.voiceChat ? "primary" : "text"}
                  icon={<PhoneOutlined />}
                  className={styles.toolButton}
                  onClick={() => handleConfigChange({ voiceChat: !localConfig.voiceChat })}
                />
              </Tooltip>

              <div className={styles.divider} />

              <Tooltip title="Audio Input">
                <Button
                  type={localConfig.audioTranscribe ? "primary" : "text"}
                  icon={<AudioOutlined />}
                  className={styles.toolButton}
                  onClick={() => handleConfigChange({ audioTranscribe: !localConfig.audioTranscribe })}
                />
              </Tooltip>

              <div className={styles.divider} />

              <Button
                type="primary"
                icon={<SendOutlined />}
                onClick={onSendClick}
                disabled={disabled || !newValue.trim()}
                className={styles.sendButton}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}