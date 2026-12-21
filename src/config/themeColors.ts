import type { EffectiveTheme } from '../hooks/useEffectiveTheme';

/**
 * Amber accent for the now marker, the axis pins, the selection frame and
 * insight arrows. The bright amber of the dark theme is hard to see on the
 * light background, so the light theme uses a deeper one.
 */
export function accentColor(theme: EffectiveTheme): string {
  return theme === 'dark' ? '#f59e0b' : '#d97706';
}
