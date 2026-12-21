import React, { createContext, useContext, useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from '../store';
import { updatePreferences } from '../store/slices/preferencesSlice';
import { applyTheme, isTheme, resolveTheme, takeThemeFromUrl, DARK_QUERY, type ResolvedTheme, type Theme } from './theme';

const ResolvedThemeContext = createContext<ResolvedTheme>('dark');

/** The theme in effect right now ('system' already resolved against the OS). */
export const useResolvedTheme = (): ResolvedTheme => useContext(ResolvedThemeContext);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const dispatch = useAppDispatch();
  const stored = useAppSelector(state => state.preferences.theme);
  const theme: Theme = isTheme(stored) ? stored : 'system';
  const [resolved, setResolved] = useState<ResolvedTheme>(() => resolveTheme(theme));

  useEffect(() => {
    const fromUrl = takeThemeFromUrl();
    if (fromUrl && fromUrl !== stored) dispatch(updatePreferences({ theme: fromUrl }));
    // Once, on load: later changes come from the switch, not the URL.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const update = () => {
      const mode = resolveTheme(theme);
      applyTheme(mode);
      setResolved(mode);
    };
    update();
    if (theme !== 'system' || !window.matchMedia) return;
    const query = window.matchMedia(DARK_QUERY);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, [theme]);

  return <ResolvedThemeContext.Provider value={resolved}>{children}</ResolvedThemeContext.Provider>;
};
