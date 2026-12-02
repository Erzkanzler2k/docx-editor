import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import type { Editor } from '@tiptap/core';

/** Перерисовывает компонент на каждую транзакцию/изменение редактора. */
export function useEditorTick(editor: Editor | null): number {
  const [version, bump] = useReducer((value: number) => value + 1, 0);

  useEffect(() => {
    if (!editor) return;
    const handler = () => bump();
    editor.on('transaction', handler);
    editor.on('selectionUpdate', handler);
    return () => {
      editor.off('transaction', handler);
      editor.off('selectionUpdate', handler);
    };
  }, [editor]);

  return version;
}

export function useDebouncedCallback<T extends (...args: never[]) => void>(
  callback: T,
  delay: number,
): [(...args: Parameters<T>) => void, () => void] {
  const timer = useRef<number | undefined>(undefined);
  const saved = useRef(callback);

  useEffect(() => {
    saved.current = callback;
  }, [callback]);

  const cancel = useCallback(() => {
    if (timer.current !== undefined) {
      window.clearTimeout(timer.current);
      timer.current = undefined;
    }
  }, []);

  const run = useCallback(
    (...args: Parameters<T>) => {
      cancel();
      timer.current = window.setTimeout(() => {
        timer.current = undefined;
        saved.current(...args);
      }, delay);
    },
    [cancel, delay],
  );

  useEffect(() => cancel, [cancel]);

  return [run, cancel];
}

export type Theme = 'light' | 'dark';

const THEME_KEY = 'docflow:theme';

function initialTheme(): Theme {
  const stored = localStorage.getItem(THEME_KEY);
  if (stored === 'light' || stored === 'dark') return stored;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function useTheme(): [Theme, () => void] {
  const [theme, setTheme] = useState<Theme>(initialTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  const toggle = useCallback(() => {
    setTheme((value) => (value === 'light' ? 'dark' : 'light'));
  }, []);

  return [theme, toggle];
}

export type Route = 'landing' | 'app';

export function useHashRoute(): Route {
  const [route, setRoute] = useState<Route>(() =>
    window.location.hash.startsWith('#/app') ? 'app' : 'landing',
  );

  useEffect(() => {
    const onChange = () => {
      setRoute(window.location.hash.startsWith('#/app') ? 'app' : 'landing');
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);

  return route;
}

export function useClickOutside<T extends HTMLElement>(
  onOutside: () => void,
  active = true,
): React.RefObject<T | null> {
  const ref = useRef<T | null>(null);

  useEffect(() => {
    if (!active) return;
    const handler = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node | null;
      if (ref.current && target && !ref.current.contains(target)) onOutside();
    };
    document.addEventListener('mousedown', handler);
    document.addEventListener('touchstart', handler);
    return () => {
      document.removeEventListener('mousedown', handler);
      document.removeEventListener('touchstart', handler);
    };
  }, [active, onOutside]);

  return ref;
}
