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
import DOMPurify from 'dompurify';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  TextSelect,
  ClipboardPaste,
  Copy,
  Eraser,
  Highlighter,
  IndentDecrease,
  IndentIncrease,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Plus,
  Scissors,
  Search,
  Strikethrough,
  Underline,
} from 'lucide-react';
import { HIGHLIGHT_COLORS, TEXT_COLORS } from '../lib/colors';
import { transformCase, type CaseMode } from '../lib/text';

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
      aria-label={label}
      className="context-menu__item"
      data-active={active ? 'true' : undefined}
      disabled={disabled}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
    >
      <span className="context-menu__icon">{icon}</span>
      <span className="context-menu__label">{label}</span>
      {hint ? <span className="kbd context-menu__kbd">{hint}</span> : null}
    </button>
  );
}

function Mini({
  icon,
  label,
  active,
  disabled,
  onClick,
}: {
  icon: ReactNode;
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      aria-label={label}
      aria-pressed={active}
      title={label}
      className="context-menu__mini"
      disabled={disabled}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
    >
      {icon}
    </button>
  );
}

function Swatch({
  color,
  label,
  onClick,
}: {
  color: string;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      aria-label={label}
      title={label}
      className="context-menu__swatch"
      style={{ background: color }}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
    />
  );
}

function Chip({
  label,
  active,
  onClick,
}: {
  label: string;
  active?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      aria-label={label}
      aria-pressed={active}
      className="context-menu__chip"
      data-active={active ? 'true' : undefined}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
    >
      {label}
    </button>
  );
}

function Header({ children }: { children: ReactNode }) {
  return <div className="context-menu__header">{children}</div>;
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
    if (!menu) return;

    const place = () => {
      if (!panelRef.current) return;
      // offsetWidth/offsetHeight не учитывают анимацию масштаба.
      const width = panelRef.current.offsetWidth;
      const height = panelRef.current.offsetHeight;
      const pad = 8;
      let left = menu.x;
      let top = menu.y;
      if (left + width > window.innerWidth - pad) left = window.innerWidth - pad - width;
      if (top + height > window.innerHeight - pad) top = window.innerHeight - pad - height;
      setStyle({ top: Math.max(pad, top), left: Math.max(pad, left) });
    };

    place();
    // Второй замер после кадра: шрифты и иконки могут догрузиться и изменить высоту.
    const frame = window.requestAnimationFrame(place);
    return () => window.cancelAnimationFrame(frame);
  }, [menu]);

  if (!menu) return null;

  const { from, to, empty } = editor.state.selection;
  const selectedText = empty ? '' : editor.state.doc.textBetween(from, to, ' ');
  const textStyle = editor.getAttributes('textStyle');
  const currentSize =
    Number.parseFloat(String(textStyle.fontSize ?? '11pt').replace('pt', '')) || 11;
  const lineHeight = String(
    (editor.isActive('heading')
      ? editor.getAttributes('heading').lineHeight
      : editor.getAttributes('paragraph').lineHeight) ?? '',
  );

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

  const paste = (mode: 'rich' | 'text') => {
    if (!navigator.clipboard) {
      onError('Вставка недоступна: браузер не даёт доступ к буферу');
      return;
    }

    const insert = (value: string) => {
      if (value) editor.chain().focus().insertContent(value).run();
    };

    const plain = () => {
      void navigator.clipboard
        .readText()
        .then(insert)
        .catch(() => onError('Разрешите доступ к буферу обмена для вставки'));
    };

    if (mode === 'text' || !navigator.clipboard.read) {
      plain();
      return;
    }

    void navigator.clipboard
      .read()
      .then(async (items) => {
        for (const item of items) {
          if (item.types.includes('text/html')) {
            const html = await item.getType('text/html');
            const raw = await html.text();
            const clean = DOMPurify.sanitize(raw, { USE_PROFILES: { html: true } });
            insert(clean);
            return;
          }
        }
        plain();
      })
      .catch(plain);
  };

  const changeCase = (mode: CaseMode) => {
    if (from === to) return;

    const ranges: Array<{ from: number; to: number; text: string }> = [];
    editor.state.doc.nodesBetween(from, to, (node, pos) => {
      if (!node.isText || !node.text) return;
      const start = Math.max(pos, from);
      const end = Math.min(pos + node.nodeSize, to);
      ranges.push({
        from: start,
        to: end,
        text: transformCase(node.text.slice(start - pos, end - pos), mode),
      });
    });

    const tr = editor.state.tr;
    for (const range of ranges.reverse()) {
      tr.insertText(range.text, range.from, range.to);
    }
    editor.view.dispatch(tr);
  };

  const setSize = (delta: number) => {
    const next = Math.min(72, Math.max(8, currentSize + delta));
    editor.chain().focus().setFontSize(`${next}pt`).run();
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
      <Item
        icon={<ClipboardPaste size={16} />}
        label="Вставить"
        hint="Ctrl+V"
        onClick={act(() => paste('rich'))}
      />
      <Item
        icon={<ClipboardPaste size={16} />}
        label="Вставить только текст"
        onClick={act(() => paste('text'))}
      />

      <Separator />
      <Header>Шрифт</Header>

      <div className="context-menu__row">
        <Mini
          icon={<Bold size={16} />}
          label="Полужирный"
          active={editor.isActive('bold')}
          onClick={act(() => editor.chain().focus().toggleBold().run())}
        />
        <Mini
          icon={<Italic size={16} />}
          label="Курсив"
          active={editor.isActive('italic')}
          onClick={act(() => editor.chain().focus().toggleItalic().run())}
        />
        <Mini
          icon={<Underline size={16} />}
          label="Подчёркнутый"
          active={editor.isActive('underline')}
          onClick={act(() => editor.chain().focus().toggleUnderline().run())}
        />
        <Mini
          icon={<Strikethrough size={16} />}
          label="Зачёркнутый"
          active={editor.isActive('strike')}
          onClick={act(() => editor.chain().focus().toggleStrike().run())}
        />
        <Mini
          icon={<Minus size={16} />}
          label="Уменьшить размер шрифта"
          onClick={act(() => setSize(-1))}
        />
        <Mini
          icon={<Plus size={16} />}
          label="Увеличить размер шрифта"
          onClick={act(() => setSize(1))}
        />
      </div>

      <div className="context-menu__row context-menu__row--swatches">
        {TEXT_COLORS.map((color) => (
          <Swatch
            key={color}
            color={color}
            label={`Цвет текста ${color}`}
            onClick={act(() => editor.chain().focus().setColor(color).run())}
          />
        ))}
        <Mini
          icon={<Eraser size={14} />}
          label="Без цвета"
          onClick={act(() => editor.chain().focus().unsetColor().run())}
        />
      </div>

      <div className="context-menu__row context-menu__row--swatches">
        {HIGHLIGHT_COLORS.map((color) => (
          <Swatch
            key={color}
            color={color}
            label={`Выделение ${color}`}
            onClick={act(() => editor.chain().focus().toggleHighlight({ color }).run())}
          />
        ))}
        <Mini
          icon={<Highlighter size={14} />}
          label="Без выделения"
          active={editor.isActive('highlight')}
          onClick={act(() => editor.chain().focus().unsetHighlight().run())}
        />
      </div>

      <div className="context-menu__row">
        <Chip label="ВСЕ ПРОПИСНЫЕ" onClick={act(() => changeCase('upper'))} />
        <Chip label="строчные" onClick={act(() => changeCase('lower'))} />
        <Chip label="С заглавной" onClick={act(() => changeCase('title'))} />
      </div>

      <Separator />
      <Header>Абзац</Header>

      <div className="context-menu__row">
        <Mini
          icon={<AlignLeft size={16} />}
          label="По левому краю"
          active={editor.isActive({ textAlign: 'left' })}
          onClick={act(() => editor.chain().focus().setTextAlign('left').run())}
        />
        <Mini
          icon={<AlignCenter size={16} />}
          label="По центру"
          active={editor.isActive({ textAlign: 'center' })}
          onClick={act(() => editor.chain().focus().setTextAlign('center').run())}
        />
        <Mini
          icon={<AlignRight size={16} />}
          label="По правому краю"
          active={editor.isActive({ textAlign: 'right' })}
          onClick={act(() => editor.chain().focus().setTextAlign('right').run())}
        />
        <Mini
          icon={<AlignJustify size={16} />}
          label="По ширине"
          active={editor.isActive({ textAlign: 'justify' })}
          onClick={act(() => editor.chain().focus().setTextAlign('justify').run())}
        />
      </div>

      <div className="context-menu__row">
        <Chip label="1,0" active={!lineHeight} onClick={act(() => editor.chain().focus().setLineHeight('').run())} />
        <Chip label="1,15" active={lineHeight === '1.15'} onClick={act(() => editor.chain().focus().setLineHeight('1.15').run())} />
        <Chip label="1,5" active={lineHeight === '1.5'} onClick={act(() => editor.chain().focus().setLineHeight('1.5').run())} />
        <Chip label="2,0" active={lineHeight === '2'} onClick={act(() => editor.chain().focus().setLineHeight('2').run())} />
      </div>

      <div className="context-menu__row">
        <Mini
          icon={<List size={16} />}
          label="Маркированный список"
          active={editor.isActive('bulletList')}
          onClick={act(() => editor.chain().focus().toggleBulletList().run())}
        />
        <Mini
          icon={<ListOrdered size={16} />}
          label="Нумерованный список"
          active={editor.isActive('orderedList')}
          onClick={act(() => editor.chain().focus().toggleOrderedList().run())}
        />
        <Mini
          icon={<IndentDecrease size={16} />}
          label="Уменьшить отступ"
          onClick={act(() => editor.chain().focus().decreaseIndent().run())}
        />
        <Mini
          icon={<IndentIncrease size={16} />}
          label="Увеличить отступ"
          onClick={act(() => editor.chain().focus().increaseIndent().run())}
        />
      </div>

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
        icon={<Search size={16} />}
        label="Найти в интернете"
        disabled={!menu.hasSelection}
        onClick={act(() => {
          window.open(
            `https://yandex.ru/search/?text=${encodeURIComponent(selectedText)}`,
            '_blank',
            'noopener,noreferrer',
          );
        })}
      />
      <Item
        icon={<Eraser size={16} />}
        label="Очистить формат"
        onClick={act(() => editor.chain().focus().unsetAllMarks().clearNodes().run())}
      />

      <Separator />

      <Item
        icon={<TextSelect size={16} />}
        label="Выделить всё"
        hint="Ctrl+A"
        onClick={act(() => editor.chain().focus().selectAll().run())}
      />
    </div>,
    document.body,
  );
}
