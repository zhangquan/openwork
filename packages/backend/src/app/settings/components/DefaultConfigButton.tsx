'use client';

import { Button } from 'antd';
import { App } from 'antd';
import { setDefaultConfiguration } from '../../actions/settings';

export default function DefaultConfigButton() {
  const { message } = App.useApp();

  const handleSetDefaults = async () => {
    try {
      const result = await setDefaultConfiguration();
      
      if (result.success) {
        message.success('Default configuration has been set successfully');
        // Reload the page to reflect changes
        window.location.reload();
      } else {
        throw new Error(result.error);
      }
    } catch (error) {
      message.error(error instanceof Error ? error.message : 'Failed to set default configuration');
    }
  };

  return (
    <Button onClick={handleSetDefaults} type="primary">
      Set Default Configuration
    </Button>
  );
} 