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
