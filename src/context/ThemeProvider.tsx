import React, { useEffect } from 'react';
import { useEffectiveTheme } from '../hooks/useEffectiveTheme';

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const theme = useEffectiveTheme();

  useEffect(() => {
    document.body.classList.toggle('theme-dark', theme === 'dark');
    document.body.classList.toggle('theme-light', theme === 'light');
  }, [theme]);

  return <>{children}</>;
};
