import React from 'react';
import { useAppDispatch, useAppSelector } from '../store';
import { updatePreferences } from '../store/slices/preferencesSlice';
import { isTheme, type Theme } from '../context/theme';

// Same order as the coding dashboard's switch: light → dark → system.
const NEXT: Record<Theme, Theme> = { light: 'dark', dark: 'system', system: 'light' };
const LABEL: Record<Theme, string> = { light: 'Light', dark: 'Dark', system: 'System' };
const ICON: Record<Theme, string> = { light: 'bi-sun', dark: 'bi-moon-stars', system: 'bi-circle-half' };

/** Top-bar button that steps through Light, Dark and System (follows the OS). */
const ThemeSwitch: React.FC = () => {
  const dispatch = useAppDispatch();
  const stored = useAppSelector(state => state.preferences.theme);
  const theme: Theme = isTheme(stored) ? stored : 'system';
  const title = `Theme: ${LABEL[theme]}${theme === 'system' ? ' (follows the OS)' : ''} · click for ${LABEL[NEXT[theme]]}`;

  return (
    <button
      className="btn btn-sm"
      style={{
        backgroundColor: 'transparent',
        border: '1px solid var(--tl-btn-border)',
        color: 'var(--tl-btn-text)',
        borderRadius: '6px',
        padding: '0.375rem 0.75rem',
        transition: 'all 0.2s ease'
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.backgroundColor = 'var(--tl-btn-hover-bg)';
        e.currentTarget.style.borderColor = 'var(--tl-btn-hover-border)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.backgroundColor = 'transparent';
        e.currentTarget.style.borderColor = 'var(--tl-btn-border)';
      }}
      title={title}
      aria-label={title}
      data-theme-choice={theme}
      onClick={() => dispatch(updatePreferences({ theme: NEXT[theme] }))}
    >
      <i className={`bi ${ICON[theme]}`} />
    </button>
  );
};

export default ThemeSwitch;
