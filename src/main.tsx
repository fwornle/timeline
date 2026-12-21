import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap/dist/js/bootstrap.bundle.min.js';
import 'bootstrap-icons/font/bootstrap-icons.css';
import { Provider } from 'react-redux';
import { store } from './store';
import { ThemeProvider } from './context/ThemeProvider';
import { applyTheme, isTheme, resolveTheme } from './context/theme';
import { initializePerformanceMonitoring } from './utils/performance';

// Initialize performance monitoring
initializePerformanceMonitoring();

// Paint the stored theme before the first render, so the page does not flash
// the other one while React mounts.
const storedTheme = store.getState().preferences.theme;
applyTheme(resolveTheme(isTheme(storedTheme) ? storedTheme : 'system'));

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <ThemeProvider>
        <App />
      </ThemeProvider>
    </Provider>
  </StrictMode>,
)
