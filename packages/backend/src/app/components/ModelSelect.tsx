'use client';

import { Select } from 'antd';
import { useEffect, useState } from 'react';
import { LLMProviderEnum } from '@/config/llm-config';
import { getProviderModels, getProviderModelsByType } from '@/app/actions/provider';
import styles from './ModelSelect.module.css';
import { ProviderModel, ProviderSetting, ModelType } from '@prisma/client';

interface ModelSelectProps {
  value?: string;
  onChange?: (model: ProviderModel) => void;
  disabled?: boolean;
  provider?: ProviderSetting | null;
  type?: ModelType;
}

export default function ModelSelect({
  value,
  onChange,
  disabled,
  provider,
  type = 'llm'
}: ModelSelectProps) {
  const [models, setModels] = useState<ProviderModel[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!provider) return;

    const loadModels = async () => {
      setLoading(true);
      try {
        const result = await getProviderModelsByType(provider, type);
        if (result.success) {
          setModels(result.data as ProviderModel[]);
        }
      } catch (error) {
        console.error('Failed to load models:', error);
      } finally {
        setLoading(false);
      }
    };

    loadModels();
  }, [provider, type]);

  return (
    <div className={styles.modelSelect}>
      <Select
        value={value}
        onChange={(value, option) => {
          if (onChange) {
            const model = models.find(m => m.name === value);
            if (model) {
              onChange(model);
            }
          }
        }}
        loading={loading}
        disabled={disabled || loading || !provider}
        placeholder={provider ? 'Select a model' : 'Please select a provider first'}
        options={models.map(model => ({
          label: model.displayName || model.name,
          value: model.name,
          disabled: !model.isEnabled || !model.isInstalled
        }))}
      />
    </div>
  );
} 