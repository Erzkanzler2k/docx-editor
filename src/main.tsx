import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles/tokens.css';
import './styles/base.css';
import './styles/shell.css';
import './styles/components.css';
import './styles/editor.css';
import './styles/landing.css';

const stored = localStorage.getItem('docflow:theme');
const initialTheme =
  stored === 'light' || stored === 'dark'
    ? stored
    : window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';

document.documentElement.dataset.theme = initialTheme;

const container = document.getElementById('root');
if (!container) throw new Error('Не найден корневой узел #root');

createRoot(container).render(<App />);

// PWA: офлайн-работа и установка. Только в собранной версии.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    const register = () => {
      const swUrl = new URL('sw.js', document.baseURI).toString();
      void navigator.serviceWorker.register(swUrl).catch(() => {
        // Без service worker приложение продолжает работать онлайн.
      });
    };
    // Регистрация не должна конкурировать с первой отрисовкой.
    const requestIdle = (
      window as Window & {
        requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number;
      }
    ).requestIdleCallback;

    if (requestIdle) {
      requestIdle(register, { timeout: 3000 });
    } else {
      window.setTimeout(register, 1500);
    }
  });
}
