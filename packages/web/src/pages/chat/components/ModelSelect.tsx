import { Select } from 'antd';
import { useEffect, useState } from 'react';
import { LLMProviderEnum } from '@/config/llm-config';
import { useModelsByType } from '@/hooks/useProvider';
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
  const { models, loading, error } = useModelsByType(provider?.id || null, type);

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
          disabled: provider?.isLocal ? !model.isInstalled : false
        }))}
      />
    </div>
  );
} 