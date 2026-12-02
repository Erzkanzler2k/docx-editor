import {
  Download,
  FileCode2,
  FilePlus2,
  Moon,
  PanelLeft,
  Printer,
  Sun,
  Upload,
} from 'lucide-react';
import { Dropdown } from './Dropdown';
import type { Theme } from '../lib/hooks';

export type SaveState = 'saved' | 'saving' | 'dirty';

interface AppBarProps {
  title: string;
  onTitleChange: (value: string) => void;
  saveState: SaveState;
  theme: Theme;
  onToggleTheme: () => void;
  onNew: () => void;
  onOpenDocx: () => void;
  onSaveDocx: () => void;
  onExportHtml: () => void;
  onPrint: () => void;
  onToggleSidebar: () => void;
  onGoHome: () => void;
}

const SAVE_LABEL: Record<SaveState, string> = {
  saved: 'Сохранено',
  saving: 'Сохранение…',
  dirty: 'Не сохранено',
};

export function AppBar({
  title,
  onTitleChange,
  saveState,
  theme,
  onToggleTheme,
  onNew,
  onOpenDocx,
  onSaveDocx,
  onExportHtml,
  onPrint,
  onToggleSidebar,
  onGoHome,
}: AppBarProps) {
  return (
    <header className="appbar">
      <button
        className="icon-btn appbar__sidebar-toggle"
        onClick={onToggleSidebar}
        aria-label="Показать список документов"
        title="Документы"
      >
        <PanelLeft size={17} />
      </button>

      <a className="brand" href="#/" aria-label="DocFlow — на главную" onClick={onGoHome}>
        <span className="brand__mark" aria-hidden="true">
          D
        </span>
        <span className="brand__name">DocFlow</span>
      </a>

      <span className="appbar__divider" aria-hidden="true" />

      <Dropdown
        ariaLabel="Меню файла"
        trigger={
          <button className="btn btn--ghost appbar__file">
            Файл <span aria-hidden="true" className="chev">▾</span>
          </button>
        }
      >
        <button className="popover__item" data-menu-item onClick={onNew}>
          <FilePlus2 size={15} /> Новый документ
        </button>
        <button className="popover__item" data-menu-item onClick={onOpenDocx}>
          <Upload size={15} /> Открыть .docx
          <span className="kbd">Ctrl+O</span>
        </button>
        <div className="popover__sep" />
        <button className="popover__item" data-menu-item onClick={onSaveDocx}>
          <Download size={15} /> Скачать .docx
          <span className="kbd">Ctrl+S</span>
        </button>
        <button className="popover__item" data-menu-item onClick={onExportHtml}>
          <FileCode2 size={15} /> Экспорт в HTML
        </button>
        <button className="popover__item" data-menu-item onClick={onPrint}>
          <Printer size={15} /> Печать или PDF
          <span className="kbd">Ctrl+P</span>
        </button>
      </Dropdown>

      <div className="appbar__title">
        <input
          className="title-input"
          value={title}
          onChange={(event) => onTitleChange(event.target.value)}
          aria-label="Название документа"
          spellCheck={false}
          maxLength={120}
        />
        <span className="save-indicator" data-state={saveState} title={SAVE_LABEL[saveState]}>
          <span className="save-indicator__dot" aria-hidden="true" />
          <span className="save-indicator__text">{SAVE_LABEL[saveState]}</span>
        </span>
      </div>

      <div className="appbar__actions">
        <button
          className="icon-btn"
          onClick={onToggleTheme}
          aria-label={theme === 'light' ? 'Включить тёмную тему' : 'Включить светлую тему'}
          title="Тема"
        >
          {theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}
        </button>
        <button className="btn btn--primary" onClick={onSaveDocx} title="Скачать документ в формате .docx">
          <Download size={15} />
          <span className="btn__label">Скачать .docx</span>
        </button>
      </div>
    </header>
  );
}
