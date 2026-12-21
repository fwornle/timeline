/** The theme choice and how it reaches the page; no React or store here. */

export type Theme = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

export const DARK_QUERY = '(prefers-color-scheme: dark)';

export function isTheme(value: unknown): value is Theme {
  return value === 'light' || value === 'dark' || value === 'system';
}

function systemTheme(): ResolvedTheme {
  return window.matchMedia?.(DARK_QUERY).matches ? 'dark' : 'light';
}

export function resolveTheme(theme: Theme): ResolvedTheme {
  return theme === 'system' ? systemTheme() : theme;
}

/**
 * Applies a resolved theme to <html>: `data-theme` drives the app's colour
 * tokens (index.css), `data-bs-theme` switches Bootstrap's components, and
 * `color-scheme` the native controls and scrollbars.
 */
export function applyTheme(mode: ResolvedTheme): void {
  const root = document.documentElement;
  root.dataset.theme = mode;
  root.dataset.bsTheme = mode;
  root.style.colorScheme = mode;
}

/**
 * `?theme=light|dark|system` on the URL: an app that links here (the coding
 * dashboard) passes its own theme, so both look the same. It is adopted as the
 * stored preference and removed from the URL, so the switch in the top bar
 * takes over from there.
 */
export function takeThemeFromUrl(): Theme | null {
  const url = new URL(window.location.href);
  const value = url.searchParams.get('theme');
  if (value === null) return null;
  url.searchParams.delete('theme');
  window.history.replaceState(window.history.state, '', url.toString());
  return isTheme(value) ? value : null;
}
