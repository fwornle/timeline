import { useEffect, useState } from 'react';
import { useAppSelector } from '../store';

export type ThemeChoice = 'system' | 'dark' | 'light';
export type EffectiveTheme = 'dark' | 'light';

const darkQuery = () =>
  typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-color-scheme: dark)')
    : null;

/** The theme the page is drawn in: the user's choice, or the OS's for 'system'. */
export function useEffectiveTheme(): EffectiveTheme {
  const choice = (useAppSelector(state => state.preferences.theme) || 'system') as ThemeChoice;
  const [osDark, setOsDark] = useState(() => darkQuery()?.matches ?? true);

  useEffect(() => {
    const q = darkQuery();
    if (!q) return;
    const onChange = (e: MediaQueryListEvent) => setOsDark(e.matches);
    q.addEventListener('change', onChange);
    return () => q.removeEventListener('change', onChange);
  }, []);

  if (choice === 'system') return osDark ? 'dark' : 'light';
  return choice;
}
