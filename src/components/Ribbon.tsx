import { useState, type ReactNode } from 'react';
import type { Editor } from '@tiptap/core';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  ChevronDown,
  Columns3,
  Eraser,
  Highlighter,
  Image as ImageIcon,
  IndentDecrease,
  IndentIncrease,
  Italic,
  Link2,
  List,
  ListChecks,
  ListOrdered,
  Maximize,
  Merge,
  Minus,
  Palette,
  RectangleHorizontal,
  RectangleVertical,
  Rows3,
  Search,
  SeparatorHorizontal,
  SplitSquareHorizontal,
  Strikethrough,
  Subscript,
  Superscript,
  Table,
  Trash2,
  Underline,
  Undo2,
  Redo2,
} from 'lucide-react';
import { Dropdown } from './Dropdown';
import { useEditorTick } from '../lib/hooks';
import type { MarginPreset } from './EditorPane';
import type { Orientation } from '../lib/page';

type TabId = 'home' | 'insert' | 'layout' | 'view';

const TABS: Array<{ id: TabId; label: string }> = [
  { id: 'home', label: 'Главная' },
  { id: 'insert', label: 'Вставка' },
  { id: 'layout', label: 'Макет' },
  { id: 'view', label: 'Вид' },
];

import { FONTS, PT_SIZES as SIZES } from '../lib/fonts';

const TEXT_COLORS = ['#16181c', '#4b4f58', '#b42318', '#9a5b00', '#067647', '#2f55d4', '#7a3ea8'];
const HIGHLIGHT_COLORS = ['#ffe58a', '#c8f7c5', '#cfe0ff', '#ffd6e7', '#f5e0b7', '#e4e4e4'];

interface RibbonProps {
  editor: Editor;
  onFind: () => void;
  onInsertImage: () => void;
  onInsertLink: () => void;
  margins: MarginPreset;
  onMarginsChange: (value: MarginPreset) => void;
  zoom: number;
  onZoomChange: (value: number) => void;
  onFitWidth: () => void;
  orientation: Orientation;
  onOrientationChange: (value: Orientation) => void;
}

function RibbonButton({
  label,
  shortcut,
  active,
  disabled,
  onClick,
  children,
  wide,
}: {
  label: string;
  shortcut?: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <button
      type="button"
      className={`ribbon-btn ${wide ? 'ribbon-btn--wide' : ''}`}
      title={shortcut ? `${label} (${shortcut})` : label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="ribbon-group">
      <div className="ribbon-group__row">{children}</div>
      <div className="ribbon-group__label">{label}</div>
    </div>
  );
}

function ColorMenu({
  kind,
  editor,
}: {
  kind: 'text' | 'highlight';
  editor: Editor;
}) {
  const current =
    kind === 'text'
      ? String(editor.getAttributes('textStyle').color ?? '')
      : String(editor.getAttributes('highlight').color ?? '');
  const colors = kind === 'text' ? TEXT_COLORS : HIGHLIGHT_COLORS;

  const apply = (color: string) => {
    if (kind === 'text') editor.chain().focus().setColor(color).run();
    else editor.chain().focus().toggleHighlight({ color }).run();
  };

  return (
    <Dropdown
      align="left"
      ariaLabel={kind === 'text' ? 'Цвет текста' : 'Цвет выделения'}
      trigger={
        <button
          type="button"
          className="color-btn"
          title={kind === 'text' ? 'Цвет текста' : 'Цвет выделения'}
          aria-label={kind === 'text' ? 'Цвет текста' : 'Цвет выделения'}
        >
          {kind === 'text' ? <Palette size={16} /> : <Highlighter size={16} />}
          <span className="color-btn__bar" style={{ background: current || (kind === 'text' ? '#16181c' : '#ffe58a') }} />
        </button>
      }
    >
      <div className="swatches">
        {colors.map((color) => (
          <button
            key={color}
            className="swatch"
            data-menu-item
            style={{ background: color }}
            title={color}
            aria-label={`Цвет ${color}`}
            onClick={() => apply(color)}
          />
        ))}
      </div>
      <div className="swatches__custom">
        <span className="popover__label" style={{ padding: 0 }}>
          Свой цвет
        </span>
        <input
          type="color"
          className="swatches__input"
          value={/^#[0-9a-f]{6}$/i.test(current) ? current : kind === 'text' ? '#16181c' : '#ffe58a'}
          onChange={(event) => apply(event.target.value)}
          aria-label="Выбрать свой цвет"
        />
      </div>
      <div className="popover__sep" />
      <button
        className="popover__item"
        data-menu-item
        onClick={() => {
          if (kind === 'text') editor.chain().focus().unsetColor().run();
          else editor.chain().focus().unsetHighlight().run();
        }}
      >
        <Eraser size={16} /> {kind === 'text' ? 'Без цвета' : 'Без выделения'}
      </button>
    </Dropdown>
  );
}

function TableGrid({ editor }: { editor: Editor }) {
  const [hover, setHover] = useState({ rows: 0, cols: 0 });
  const size = 6;

  return (
    <Dropdown
      ariaLabel="Вставить таблицу"
      trigger={
        <button type="button" className="ribbon-btn" title="Вставить таблицу" aria-label="Вставить таблицу">
          <Table size={16} />
          <ChevronDown size={12} className="ribbon-btn__chevron" />
        </button>
      }
    >
      <div className="table-picker" onMouseLeave={() => setHover({ rows: 0, cols: 0 })}>
        {Array.from({ length: size }, (_, row) => (
          <div className="table-picker__row" key={row}>
            {Array.from({ length: size }, (_, col) => (
              <button
                key={col}
                className="table-picker__cell"
                data-active={row < hover.rows && col < hover.cols}
                aria-label={`${row + 1} на ${col + 1}`}
                onMouseEnter={() => setHover({ rows: row + 1, cols: col + 1 })}
                onClick={() =>
                  editor
                    .chain()
                    .focus()
                    .insertTable({ rows: row + 1, cols: col + 1, withHeaderRow: true })
                    .run()
                }
              />
            ))}
          </div>
        ))}
        <div className="table-picker__label">
          {hover.rows > 0 ? `${hover.rows} × ${hover.cols}` : 'Выберите размер'}
        </div>
      </div>
    </Dropdown>
  );
}

export function Ribbon({
  editor,
  onFind,
  onInsertImage,
  onInsertLink,
  margins,
  onMarginsChange,
  zoom,
  onZoomChange,
  onFitWidth,
  orientation,
  onOrientationChange,
}: RibbonProps) {
  const [tab, setTab] = useState<TabId>('home');
  useEditorTick(editor);

  const textStyle = editor.getAttributes('textStyle');
  const currentFont = String(textStyle.fontFamily ?? 'Calibri');
  const rawSize = String(textStyle.fontSize ?? '').replace(/pt$/, '');
  const currentSize = rawSize || '11';
  const inTable = editor.isActive('table');

  const lineHeightAttrs = editor.isActive('heading')
    ? editor.getAttributes('heading')
    : editor.getAttributes('paragraph');
  const currentLineHeight = String(lineHeightAttrs.lineHeight ?? '');

  const blockType = editor.isActive('heading', { level: 1 })
    ? 'h1'
    : editor.isActive('heading', { level: 2 })
      ? 'h2'
      : editor.isActive('heading', { level: 3 })
        ? 'h3'
        : editor.isActive('heading', { level: 4 })
          ? 'h4'
          : editor.isActive('blockquote')
            ? 'blockquote'
            : editor.isActive('codeBlock')
              ? 'codeBlock'
              : 'p';

  const applyBlock = (value: string) => {
    const chain = editor.chain().focus();
    switch (value) {
      case 'h1':
        chain.setHeading({ level: 1 }).run();
        break;
      case 'h2':
        chain.setHeading({ level: 2 }).run();
        break;
      case 'h3':
        chain.setHeading({ level: 3 }).run();
        break;
      case 'h4':
        chain.setHeading({ level: 4 }).run();
        break;
      case 'blockquote':
        chain.toggleBlockquote().run();
        break;
      case 'codeBlock':
        chain.toggleCodeBlock().run();
        break;
      default:
        chain.setParagraph().run();
    }
  };

  const tableGroup = inTable ? (
    <Group label="Таблица">
      <Dropdown
        ariaLabel="Таблица"
        trigger={
          <button className="ribbon-btn ribbon-btn--wide" title="Действия с таблицей">
            <Table size={16} /> Таблица
            <ChevronDown size={12} className="ribbon-btn__chevron" />
          </button>
        }
      >
        <button
          className="popover__item"
          data-menu-item
          onClick={() => editor.chain().focus().addRowAfter().run()}
        >
          <Rows3 size={16} /> Добавить строку
        </button>
        <button
          className="popover__item"
          data-menu-item
          onClick={() => editor.chain().focus().addColumnAfter().run()}
        >
          <Columns3 size={16} /> Добавить колонку
        </button>
        <div className="popover__sep" />
        <button
          className="popover__item"
          data-menu-item
          onClick={() => editor.chain().focus().selectRow().run()}
        >
          <Rows3 size={16} /> Выделить строку
        </button>
        <button
          className="popover__item"
          data-menu-item
          onClick={() => editor.chain().focus().selectColumn().run()}
        >
          <Columns3 size={16} /> Выделить колонку
        </button>
        <div className="popover__sep" />
        <button
          className="popover__item"
          data-menu-item
          onClick={() => editor.chain().focus().mergeCells().run()}
        >
          <Merge size={16} /> Объединить ячейки
        </button>
        <button
          className="popover__item"
          data-menu-item
          onClick={() => editor.chain().focus().splitCell().run()}
        >
          <SplitSquareHorizontal size={16} /> Разъединить ячейки
        </button>
        <div className="popover__sep" />
        <button
          className="popover__item"
          data-menu-item
          onClick={() => editor.chain().focus().deleteRow().run()}
        >
          <Minus size={16} /> Удалить строку
        </button>
        <button
          className="popover__item"
          data-menu-item
          onClick={() => editor.chain().focus().deleteColumn().run()}
        >
          <Trash2 size={16} /> Удалить колонку
        </button>
        <button
          className="popover__item popover__item--danger"
          data-menu-item
          onClick={() => editor.chain().focus().deleteTable().run()}
        >
          <Table size={16} /> Удалить таблицу
        </button>
      </Dropdown>
    </Group>
  ) : null;

  return (
    <>
      <div className="tabs" role="tablist" aria-label="Вкладки редактора">
        {TABS.map((item) => (
          <button
            key={item.id}
            className="tab"
            role="tab"
            aria-selected={tab === item.id}
            aria-controls={`ribbon-${item.id}`}
            id={`tab-${item.id}`}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="ribbon-wrap">
        <div
          className="ribbon"
          role="tabpanel"
          id={`ribbon-${tab}`}
          aria-labelledby={`tab-${tab}`}
        >
        {tab === 'home' ? (
          <>
            <Group label="Отменить">
              <RibbonButton
                label="Отменить"
                shortcut="Ctrl+Z"
                disabled={!editor.can().undo()}
                onClick={() => editor.chain().focus().undo().run()}
              >
                <Undo2 size={16} />
              </RibbonButton>
              <RibbonButton
                label="Повторить"
                shortcut="Ctrl+Shift+Z"
                disabled={!editor.can().redo()}
                onClick={() => editor.chain().focus().redo().run()}
              >
                <Redo2 size={16} />
              </RibbonButton>
            </Group>

            <Group label="Шрифт">
              <select
                className="ribbon-select font-select"
                aria-label="Гарнитура"
                value={currentFont}
                onChange={(event) => {
                  const value = event.target.value;
                  if (value) editor.chain().focus().setFontFamily(value).run();
                  else editor.chain().focus().unsetFontFamily().run();
                }}
              >
                {FONTS.map((font) => (
                  <option key={font} value={font} style={{ fontFamily: font }}>
                    {font}
                  </option>
                ))}
              </select>
              <select
                className="ribbon-select size-select"
                aria-label="Размер шрифта"
                value={currentSize}
                onChange={(event) => {
                  const value = event.target.value;
                  if (value === '') editor.chain().focus().unsetFontSize().run();
                  else editor.chain().focus().setFontSize(`${value}pt`).run();
                }}
              >
                {!SIZES.map(String).includes(currentSize) ? (
                  <option value={currentSize}>{currentSize}</option>
                ) : null}
                {SIZES.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
              <RibbonButton
                label="Полужирный"
                shortcut="Ctrl+B"
                active={editor.isActive('bold')}
                onClick={() => editor.chain().focus().toggleBold().run()}
              >
                <Bold size={16} />
              </RibbonButton>
              <RibbonButton
                label="Курсив"
                shortcut="Ctrl+I"
                active={editor.isActive('italic')}
                onClick={() => editor.chain().focus().toggleItalic().run()}
              >
                <Italic size={16} />
              </RibbonButton>
              <RibbonButton
                label="Подчёркнутый"
                shortcut="Ctrl+U"
                active={editor.isActive('underline')}
                onClick={() => editor.chain().focus().toggleUnderline().run()}
              >
                <Underline size={16} />
              </RibbonButton>
              <RibbonButton
                label="Зачёркнутый"
                shortcut="Ctrl+Shift+X"
                active={editor.isActive('strike')}
                onClick={() => editor.chain().focus().toggleStrike().run()}
              >
                <Strikethrough size={16} />
              </RibbonButton>
              <ColorMenu kind="text" editor={editor} />
              <ColorMenu kind="highlight" editor={editor} />
              <RibbonButton
                label="Надстрочный"
                active={editor.isActive('superscript')}
                onClick={() => editor.chain().focus().toggleSuperscript().run()}
              >
                <Superscript size={16} />
              </RibbonButton>
              <RibbonButton
                label="Подстрочный"
                active={editor.isActive('subscript')}
                onClick={() => editor.chain().focus().toggleSubscript().run()}
              >
                <Subscript size={16} />
              </RibbonButton>
              <RibbonButton
                label="Очистить форматирование"
                onClick={() =>
                  editor.chain().focus().unsetAllMarks().clearNodes().run()
                }
              >
                <Eraser size={16} />
              </RibbonButton>
            </Group>

            <Group label="Стиль абзаца">
              <select
                className="ribbon-select"
                style={{ width: 122 }}
                aria-label="Стиль абзаца"
                value={blockType}
                onChange={(event) => applyBlock(event.target.value)}
              >
                <option value="p">Обычный</option>
                <option value="h1">Заголовок 1</option>
                <option value="h2">Заголовок 2</option>
                <option value="h3">Заголовок 3</option>
                <option value="h4">Заголовок 4</option>
                <option value="blockquote">Цитата</option>
                <option value="codeBlock">Код</option>
              </select>
            </Group>

            <Group label="Абзац">
              <select
                className="ribbon-select"
                style={{ width: 88 }}
                aria-label="Межстрочный интервал"
                value={currentLineHeight}
                onChange={(event) =>
                  editor.chain().focus().setLineHeight(event.target.value).run()
                }
              >
                <option value="">1,0</option>
                <option value="1.15">1,15</option>
                <option value="1.5">1,5</option>
                <option value="2">2,0</option>
                {currentLineHeight &&
                !['1', '1.15', '1.5', '2'].includes(currentLineHeight) ? (
                  <option value={currentLineHeight}>{currentLineHeight}</option>
                ) : null}
              </select>
              <RibbonButton
                label="Маркированный список"
                active={editor.isActive('bulletList')}
                onClick={() => editor.chain().focus().toggleBulletList().run()}
              >
                <List size={16} />
              </RibbonButton>
              <RibbonButton
                label="Нумерованный список"
                active={editor.isActive('orderedList')}
                onClick={() => editor.chain().focus().toggleOrderedList().run()}
              >
                <ListOrdered size={16} />
              </RibbonButton>
              <RibbonButton
                label="Чек-лист"
                active={editor.isActive('taskList')}
                onClick={() => editor.chain().focus().toggleTaskList().run()}
              >
                <ListChecks size={16} />
              </RibbonButton>
              <span className="ribbon-divider" aria-hidden="true" />
              <RibbonButton
                label="По левому краю"
                active={editor.isActive({ textAlign: 'left' })}
                onClick={() => editor.chain().focus().setTextAlign('left').run()}
              >
                <AlignLeft size={16} />
              </RibbonButton>
              <RibbonButton
                label="По центру"
                active={editor.isActive({ textAlign: 'center' })}
                onClick={() => editor.chain().focus().setTextAlign('center').run()}
              >
                <AlignCenter size={16} />
              </RibbonButton>
              <RibbonButton
                label="По правому краю"
                active={editor.isActive({ textAlign: 'right' })}
                onClick={() => editor.chain().focus().setTextAlign('right').run()}
              >
                <AlignRight size={16} />
              </RibbonButton>
              <RibbonButton
                label="По ширине"
                active={editor.isActive({ textAlign: 'justify' })}
                onClick={() => editor.chain().focus().setTextAlign('justify').run()}
              >
                <AlignJustify size={16} />
              </RibbonButton>
              <span className="ribbon-divider" aria-hidden="true" />
              <RibbonButton
                label="Увеличить отступ"
                onClick={() => editor.chain().focus().increaseIndent().run()}
              >
                <IndentIncrease size={16} />
              </RibbonButton>
              <RibbonButton
                label="Уменьшить отступ"
                onClick={() => editor.chain().focus().decreaseIndent().run()}
              >
                <IndentDecrease size={16} />
              </RibbonButton>
            </Group>

            <Group label="Поиск">
              <RibbonButton label="Найти и заменить" shortcut="Ctrl+F" onClick={onFind} wide>
                <Search size={16} /> Найти
              </RibbonButton>
            </Group>

            {tableGroup}
          </>
        ) : null}

        {tab === 'insert' ? (
          <>
            <Group label="Таблица">
              <TableGrid editor={editor} />
            </Group>
            <Group label="Иллюстрации">
              <RibbonButton label="Картинка из файла" onClick={onInsertImage} wide>
                <ImageIcon size={16} /> Картинка
              </RibbonButton>
            </Group>
            <Group label="Связи">
              <RibbonButton label="Вставить ссылку" shortcut="Ctrl+K" onClick={onInsertLink} wide>
                <Link2 size={16} /> Ссылка
              </RibbonButton>
            </Group>
            <Group label="Структура">
              <RibbonButton label="Разрыв страницы" onClick={() => editor.chain().focus().setPageBreak().run()} wide>
                <SeparatorHorizontal size={16} /> Разрыв
              </RibbonButton>
              <RibbonButton
                label="Горизонтальная линия"
                onClick={() => editor.chain().focus().setHorizontalRule().run()}
              >
                <Minus size={16} />
              </RibbonButton>
            </Group>
            {tableGroup}
          </>
        ) : null}

        {tab === 'layout' ? (
          <>
            <Group label="Поля страницы">
              {(['normal', 'narrow', 'wide'] as const).map((preset) => (
                <RibbonButton
                  key={preset}
                  label={
                    preset === 'normal'
                      ? 'Обычные поля'
                      : preset === 'narrow'
                        ? 'Узкие поля'
                        : 'Широкие поля'
                  }
                  active={margins === preset}
                  onClick={() => onMarginsChange(preset)}
                  wide
                >
                  {preset === 'normal' ? 'Обычные' : preset === 'narrow' ? 'Узкие' : 'Широкие'}
                </RibbonButton>
              ))}
            </Group>
            <Group label="Отступ абзаца">
              <RibbonButton
                label="Увеличить отступ"
                onClick={() => editor.chain().focus().increaseIndent().run()}
              >
                <IndentIncrease size={16} />
              </RibbonButton>
              <RibbonButton
                label="Уменьшить отступ"
                onClick={() => editor.chain().focus().decreaseIndent().run()}
              >
                <IndentDecrease size={16} />
              </RibbonButton>
            </Group>
            <Group label="Ориентация">
              <RibbonButton
                label="Книжная ориентация"
                active={orientation === 'portrait'}
                onClick={() => onOrientationChange('portrait')}
                wide
              >
                <RectangleVertical size={16} /> Книжная
              </RibbonButton>
              <RibbonButton
                label="Альбомная ориентация"
                active={orientation === 'landscape'}
                onClick={() => onOrientationChange('landscape')}
                wide
              >
                <RectangleHorizontal size={16} /> Альбомная
              </RibbonButton>
            </Group>
            <Group label="Формат">
              <span className="ribbon-note">A4 · 210 × 297 мм</span>
            </Group>
          </>
        ) : null}

        {tab === 'view' ? (
          <>
            <Group label="Масштаб">
              <select
                className="ribbon-select"
                style={{ width: 90 }}
                aria-label="Масштаб"
                value={String(Math.round(zoom * 100))}
                onChange={(event) => onZoomChange(Number(event.target.value) / 100)}
              >
                {[50, 75, 90, 100, 125, 150, 200].map((value) => (
                  <option key={value} value={value}>
                    {value}%
                  </option>
                ))}
              </select>
              <RibbonButton label="По ширине страницы" onClick={onFitWidth} wide>
                По ширине
              </RibbonButton>
            </Group>
            <Group label="Окно">
              <RibbonButton
                label="Во весь экран"
                onClick={() => {
                  if (document.fullscreenElement) void document.exitFullscreen();
                  else void document.documentElement.requestFullscreen?.();
                }}
                wide
              >
                <Maximize size={16} /> На весь экран
              </RibbonButton>
            </Group>
          </>
          ) : null}
        </div>
      </div>
    </>
  );
}
