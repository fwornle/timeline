// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { applyTheme, isTheme, resolveTheme, takeThemeFromUrl } from './theme';

function osPrefersDark(dark: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: dark && query === '(prefers-color-scheme: dark)',
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

afterEach(() => {
  vi.unstubAllGlobals();
  window.history.replaceState(null, '', '/');
});

describe('theme', () => {
  it('System follows the OS; Light and Dark ignore it', () => {
    osPrefersDark(true);
    expect(resolveTheme('system')).toBe('dark');
    expect(resolveTheme('light')).toBe('light');
    osPrefersDark(false);
    expect(resolveTheme('system')).toBe('light');
    expect(resolveTheme('dark')).toBe('dark');
  });

  it('applies the resolved theme to <html> for the tokens, Bootstrap and native controls', () => {
    applyTheme('light');
    const root = document.documentElement;
    expect(root.dataset.theme).toBe('light');
    expect(root.dataset.bsTheme).toBe('light');
    expect(root.style.colorScheme).toBe('light');
    applyTheme('dark');
    expect(root.dataset.theme).toBe('dark');
  });

  it('takes ?theme= from the URL once and leaves the other parameters', () => {
    window.history.replaceState(null, '', '/?source=dolt&theme=dark');
    expect(takeThemeFromUrl()).toBe('dark');
    expect(window.location.search).toBe('?source=dolt');
    expect(takeThemeFromUrl()).toBeNull();
  });

  it('drops an unknown ?theme= value', () => {
    window.history.replaceState(null, '', '/?theme=purple');
    expect(takeThemeFromUrl()).toBeNull();
    expect(window.location.search).toBe('');
    expect(isTheme('purple')).toBe(false);
  });
});
