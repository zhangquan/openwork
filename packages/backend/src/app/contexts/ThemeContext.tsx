'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { theme } from 'antd';
import { ThemeConfig } from 'antd/es/config-provider/context';
import { cookies } from 'next/headers';

const defaultTheme: ThemeConfig = {
  algorithm: theme.defaultAlgorithm,
  token: {
    fontSize: 16,
    colorPrimary: '#52c41a',
  },
};

const darkTheme: ThemeConfig = {
  algorithm: theme.darkAlgorithm,
  token: {
    fontSize: 16,
    colorPrimary: '#52c41a',
  },
};

interface ThemeContextType {
  isDark: boolean;
  toggleTheme: () => void;
  themeConfig: ThemeConfig;
}

const ThemeContext = createContext<ThemeContextType>({
  isDark: false,
  toggleTheme: () => {},
  themeConfig: defaultTheme,
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [isDark, setIsDark] = useState(false);
  const [themeConfig, setThemeConfig] = useState<ThemeConfig>(defaultTheme);

  useEffect(() => {
    // Get theme preference from cookies
    const theme = document.cookie.split('; ').find(row => row.startsWith('theme='))?.split('=')[1];
    const prefersDark = theme === 'dark' || (!theme && window.matchMedia('(prefers-color-scheme: dark)').matches);
    setIsDark(prefersDark);
    setThemeConfig(prefersDark ? darkTheme : defaultTheme);
  }, []);

  const toggleTheme = () => {
    const newIsDark = !isDark;
    setIsDark(newIsDark);
    setThemeConfig(newIsDark ? darkTheme : defaultTheme);
    
    // Save theme preference to cookies
    document.cookie = `theme=${newIsDark ? 'dark' : 'light'}; path=/; max-age=${60 * 60 * 24 * 365}`;
  };

  return (
    <ThemeContext.Provider value={{ isDark, toggleTheme, themeConfig }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext); 