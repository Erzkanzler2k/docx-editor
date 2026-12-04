import { lazy, Suspense, useEffect } from 'react';
import { ToastProvider } from './components/Toasts';
import { useHashRoute } from './lib/hooks';
import { Landing } from './pages/Landing';

const Workspace = lazy(() =>
  import('./pages/Workspace').then((module) => ({ default: module.Workspace })),
);

const TITLES = {
  landing: 'DocFlow — бесплатный онлайн-редактор документов Word (.docx)',
  app: 'DocFlow — редактор документа',
} as const;

export function App() {
  const route = useHashRoute();

  useEffect(() => {
    document.title = TITLES[route];
  }, [route]);

  // Редактор грузится отдельным чанком. На лендинге подтягиваем его в простое,
  // чтобы переход был мгновенным и офлайн-режим работал после первого визита.
  useEffect(() => {
    if (route !== 'landing') return;

    let cancelled = false;
    const prefetch = async () => {
      // Ждём активный service worker, чтобы чанк попал в офлайн-кэш.
      if ('serviceWorker' in navigator) {
        try {
          await navigator.serviceWorker.ready;
        } catch {
          // Без SW чанк всё равно загрузится и останется в HTTP-кэше.
        }
      }
      if (!cancelled) await import('./pages/Workspace');
    };

    const requestIdle = (
      window as Window & {
        requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number;
      }
    ).requestIdleCallback;

    if (requestIdle) {
      requestIdle(() => void prefetch(), { timeout: 4000 });
      return;
    }
    const timer = window.setTimeout(() => void prefetch(), 2500);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [route]);

  return (
    <ToastProvider>
      {route === 'app' ? (
        <Suspense fallback={<div className="app-loading">Загружаем редактор…</div>}>
          <Workspace />
        </Suspense>
      ) : (
        <Landing />
      )}
    </ToastProvider>
  );
}
