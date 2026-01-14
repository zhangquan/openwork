import { BaseModel, ID } from './common';
import { Settings } from './settings';

export interface User extends BaseModel {
  username: string;
  displayName?: string;
  email?: string;
  avatar?: string;
  theme?: string;
  settings?: Settings;
}

export interface UserPreferences {
  theme: 'light' | 'dark';
  language?: string;
  timezone?: string;
} 