import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import type { Editor } from '@tiptap/core';
import {
  Bold,
  ClipboardPaste,
  Copy,
  Eraser,
  Italic,
  Link2,
  Scissors,
  Search,
  Strikethrough,
  Underline,
} from 'lucide-react';

interface EditorContextMenuProps {
  editor: Editor;
  onLink: () => void;
  onFind: (query: string) => void;
  onError: (message: string) => void;
}

interface MenuPosition {
  x: number;
  y: number;
  hasSelection: boolean;
}

function Item({
  icon,
  label,
  hint,
  disabled,
  active,
  onClick,
}: {
  icon: ReactNode;
  label: string;
  hint?: string;
  disabled?: boolean;
  active?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      className="context-menu__item"
      data-active={active ? 'true' : undefined}
      disabled={disabled}
      // Не даём меню забрать фокус и сбросить выделение в редакторе.
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
    >
      <span className="context-menu__icon">{icon}</span>
      <span className="context-menu__label">{label}</span>
      {hint ? <span className="kbd context-menu__kbd">{hint}</span> : null}
    </button>
  );
}

function Separator() {
  return <div className="context-menu__sep" role="separator" />;
}

export function EditorContextMenu({ editor, onLink, onFind, onError }: EditorContextMenuProps) {
  const [menu, setMenu] = useState<MenuPosition | null>(null);
  const [style, setStyle] = useState({ top: 0, left: 0 });
  const panelRef = useRef<HTMLDivElement | null>(null);

  const close = useCallback(() => setMenu(null), []);

  useEffect(() => {
    // Меню работает по всему листу A4, как в Word, а не только по строке текста.
    const dom =
      (editor.view.dom.closest('.page') as HTMLElement | null) ??
      (editor.view.dom as HTMLElement);

    const onContextMenu = (event: MouseEvent) => {
      if (!(event.target instanceof Node) || !dom.contains(event.target)) return;
      event.preventDefault();

      let coords: { pos: number } | null = null;
      try {
        coords = editor.view.posAtCoords({ left: event.clientX, top: event.clientY });
      } catch {
        coords = null;
      }
      const { from, to, empty } = editor.state.selection;

      if (typeof coords?.pos === 'number') {
        const insideSelection = !empty && coords.pos >= from && coords.pos <= to;
        if (!insideSelection) {
          editor.chain().focus().setTextSelection(coords.pos).run();
        }
      }

      setMenu({
        x: event.clientX,
        y: event.clientY,
        hasSelection: !editor.state.selection.empty,
      });
    };

    dom.addEventListener('contextmenu', onContextMenu);
    return () => dom.removeEventListener('contextmenu', onContextMenu);
  }, [editor]);

  useEffect(() => {
    if (!menu) return;

    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node | null;
      if (target && panelRef.current?.contains(target)) return;
      close();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    const onViewportChange = () => close();

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown);
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', onViewportChange);
    window.addEventListener('scroll', onViewportChange, true);

    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onViewportChange);
      window.removeEventListener('scroll', onViewportChange, true);
    };
  }, [menu, close]);

  useLayoutEffect(() => {
    if (!menu || !panelRef.current) return;
    const rect = panelRef.current.getBoundingClientRect();
    const pad = 8;
    let left = menu.x;
    let top = menu.y;
    if (left + rect.width > window.innerWidth - pad) left = window.innerWidth - pad - rect.width;
    if (top + rect.height > window.innerHeight - pad) top = window.innerHeight - pad - rect.height;
    setStyle({ top: Math.max(pad, top), left: Math.max(pad, left) });
  }, [menu]);

  if (!menu) return null;

  const selectedText = editor.state.selection.empty
    ? ''
    : editor.state.doc.textBetween(editor.state.selection.from, editor.state.selection.to, ' ');

  const copy = () => {
    try {
      if (!document.execCommand('copy')) throw new Error('copy rejected');
    } catch {
      void navigator.clipboard?.writeText(selectedText).catch(() => {
        onError('Браузер не разрешил копирование');
      });
    }
  };

  const cut = () => {
    try {
      if (!document.execCommand('cut')) throw new Error('cut rejected');
    } catch {
      void navigator.clipboard
        ?.writeText(selectedText)
        .then(() => editor.chain().focus().deleteSelection().run())
        .catch(() => onError('Браузер не разрешил вырезание'));
    }
  };

  const paste = () => {
    if (!navigator.clipboard?.readText) {
      onError('Вставка недоступна: браузер не даёт доступ к буферу');
      return;
    }
    void navigator.clipboard
      .readText()
      .then((text) => {
        if (text) editor.chain().focus().insertContent(text).run();
      })
      .catch(() => onError('Разрешите доступ к буферу обмена для вставки'));
  };

  const act = (action: () => void) => () => {
    action();
    close();
  };

  return createPortal(
    <div
      ref={panelRef}
      className="context-menu"
      role="menu"
      aria-label="Действия с текстом"
      style={style}
      onContextMenu={(event) => event.preventDefault()}
    >
      <Item
        icon={<Scissors size={16} />}
        label="Вырезать"
        hint="Ctrl+X"
        disabled={!menu.hasSelection}
        onClick={act(cut)}
      />
      <Item
        icon={<Copy size={16} />}
        label="Копировать"
        hint="Ctrl+C"
        disabled={!menu.hasSelection}
        onClick={act(copy)}
      />
      <Item icon={<ClipboardPaste size={16} />} label="Вставить" hint="Ctrl+V" onClick={act(paste)} />

      <Separator />

      <Item
        icon={<Bold size={16} />}
        label="Полужирный"
        hint="Ctrl+B"
        active={editor.isActive('bold')}
        onClick={act(() => editor.chain().focus().toggleBold().run())}
      />
      <Item
        icon={<Italic size={16} />}
        label="Курсив"
        hint="Ctrl+I"
        active={editor.isActive('italic')}
        onClick={act(() => editor.chain().focus().toggleItalic().run())}
      />
      <Item
        icon={<Underline size={16} />}
        label="Подчёркнутый"
        hint="Ctrl+U"
        active={editor.isActive('underline')}
        onClick={act(() => editor.chain().focus().toggleUnderline().run())}
      />
      <Item
        icon={<Strikethrough size={16} />}
        label="Зачёркнутый"
        active={editor.isActive('strike')}
        onClick={act(() => editor.chain().focus().toggleStrike().run())}
      />

      <Separator />

      <Item
        icon={<Link2 size={16} />}
        label="Ссылка…"
        disabled={!menu.hasSelection}
        onClick={act(onLink)}
      />
      <Item
        icon={<Search size={16} />}
        label="Найти в документе"
        hint="Ctrl+F"
        disabled={!menu.hasSelection}
        onClick={act(() => onFind(selectedText))}
      />
      <Item
        icon={<Eraser size={16} />}
        label="Очистить формат"
        onClick={act(() => editor.chain().focus().unsetAllMarks().clearNodes().run())}
      />

      <Separator />

      <Item
        icon={<span className="context-menu__glyph">A</span>}
        label="Выделить всё"
        hint="Ctrl+A"
        onClick={act(() => editor.chain().focus().selectAll().run())}
      />
    </div>,
    document.body,
  );
}
