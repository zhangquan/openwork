import axios from 'axios';
import { Settings } from '@/types/settings';

const API_BASE_URL = process.env.REACT_APP_API_URL || '/api';

export async function saveSettings(settings: Partial<Settings>) {
  try {
    const response = await axios.post(`${API_BASE_URL}/settings`, settings);
    return {
      success: true,
      data: response.data
    };
  } catch (error) {
    console.error('Failed to save settings:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred'
    };
  }
}

export async function loadSettings() {
  try {
    const response = await axios.get(`${API_BASE_URL}/settings`);
    return {
      success: true,
      data: response.data
    };
  } catch (error) {
    console.error('Failed to load settings:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred'
    };
  }
}

export async function setDefaultConfiguration() {
  try {
    const response = await axios.post(`${API_BASE_URL}/settings/default`);
    return {
      success: true,
      data: response.data
    };
  } catch (error) {
    console.error('Failed to set default configuration:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred'
    };
  }
} 