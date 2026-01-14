'use client';

import { Button } from 'antd';
import { useTheme } from '../../components/contexts/ThemeContext';
import { MoonOutlined, SunOutlined } from '@ant-design/icons';
import styles from './ThemeToggle.module.css';

export default function ThemeToggle() {
  const { isDarkMode, toggleTheme } = useTheme();

  return (
    <Button
      type="text"
      className={styles.themeToggle}
      onClick={toggleTheme}
      icon={isDarkMode ? <SunOutlined /> : <MoonOutlined />}
    >
      {isDarkMode ? 'Light Mode' : 'Dark Mode'}
    </Button>
  );
} 