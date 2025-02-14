'use client';

import { Select, Tag } from 'antd';
import { useEffect, useState } from 'react';
import { getProviderSettings } from '../actions/provider';
import { LLMProviderEnum } from '@/config/llm-config';
import { providerConfigs } from '@/config/provider-configs';
import { ProviderSetting, ProviderModel } from '@prisma/client';

interface ProviderSelectProps {
  value?: LLMProviderEnum;
  onChange?: (value: ProviderSetting & { models: ProviderModel[] }) => void;
  disabled?: boolean;
}

export default function ProviderSelect({
  value,
  onChange,
  disabled
}: ProviderSelectProps) {
  const [providers, setProviders] = useState<(ProviderSetting & { models: ProviderModel[] })[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadProviders = async () => {
      try {
        const result = await getProviderSettings();
        if (result.success) {
          setProviders(result.data);
        }
      } catch (error) {
        console.error('Failed to load providers:', error);
      } finally {
        setLoading(false);
      }
    };
    loadProviders();
  }, []);

  return (
    <Select
      value={value}
      onChange={(value, option) => {
        if (onChange) {
          const provider = providers.find(p => p.provider === value);
          if (provider) {
            onChange(provider);
          }
        }
      }}
      disabled={disabled || loading}
      loading={loading}
      placeholder="Select a provider"
    >
      {Object.entries(providerConfigs).map(([key, config]) => {
        const provider = providers.find(p => p.provider === key);
        const isEnabled = provider?.isEnabled ?? false;
        const isSupported = config.supported;

        return (
          <Select.Option 
            key={key} 
            value={key}
            disabled={!isSupported || !isEnabled}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>
                {config.icon} {config.label}
              </span>
              <div>
                {!isSupported && (
                  <Tag color="default">Coming Soon</Tag>
                )}
                {isSupported && (
                  <Tag color={isEnabled ? 'success' : 'warning'}>
                    {isEnabled ? 'Enabled' : 'Not Configured'}
                  </Tag>
                )}
              </div>
            </div>
          </Select.Option>
        );
      })}
    </Select>
  );
} 