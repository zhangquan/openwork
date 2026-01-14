'use client';

import { Select, Tag } from 'antd';
import { useEffect, useState } from 'react';
import { LLMProviderEnum } from '@/config/llm-config';
import { providerConfigs } from '@/config/provider-configs';
import { ProviderSetting, ProviderModel } from '@prisma/client';
import { useProviderStore } from '@/store/provider';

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
  const { providers, loading, getProviders } = useProviderStore();

  useEffect(() => {
    // Load providers from the store instead of using Next.js server action
    getProviders();
  }, [getProviders]);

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