import { Settings } from './settings';

export interface User {
  id: string;
  username: string;
  displayName: string;
  theme?: string;
  settings?: Settings;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserPreferences {
  theme: 'light' | 'dark';
  language?: string;
  timezone?: string;
} 