import { useEffect } from 'react';
import { ToastProvider } from './components/Toasts';
import { useHashRoute } from './lib/hooks';
import { Landing } from './pages/Landing';
import { Workspace } from './pages/Workspace';

const TITLES = {
  landing: 'DocFlow — бесплатный онлайн-редактор документов Word (.docx)',
  app: 'DocFlow — редактор документа',
} as const;

export function App() {
  const route = useHashRoute();

  useEffect(() => {
    document.title = TITLES[route];
  }, [route]);

  return (
    <ToastProvider>{route === 'app' ? <Workspace /> : <Landing />}</ToastProvider>
  );
}
