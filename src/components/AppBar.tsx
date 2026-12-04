import {
  Archive,
  ArchiveRestore,
  Download,
  FileCode2,
  FilePlus2,
  History,
  PanelTop,
  Moon,
  PanelLeft,
  LayoutTemplate,
  Printer,
  Scissors,
  Settings,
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
  onTemplates: () => void;
  onOpenDocx: () => void;
  onSaveDocx: () => void;
  onExportHtml: () => void;
  onExportBackup: () => void;
  onRestoreBackup: () => void;
  onHistory: () => void;
  onSettings: () => void;
  onHeaders: () => void;
  onExportSelection: () => void;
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
  onTemplates,
  onOpenDocx,
  onSaveDocx,
  onExportHtml,
  onExportBackup,
  onRestoreBackup,
  onHistory,
  onSettings,
  onHeaders,
  onExportSelection,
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
        <PanelLeft size={16} />
      </button>

      <a className="brand" href="#/" aria-label="DocFlow — на главную" onClick={onGoHome}>
        <span className="brand__mark" aria-hidden="true">
          D
        </span>
        <span className="brand__name">DocFlow</span>
      </a>

      <span className="appbar__divider" aria-hidden="true" />

      <Dropdown
        ariaLabel="Файл"
        trigger={
          <button className="btn btn--ghost appbar__file">
            Файл <span aria-hidden="true" className="chev">▾</span>
          </button>
        }
      >
        <button className="popover__item" data-menu-item onClick={onNew}>
          <FilePlus2 size={16} /> Новый документ
        </button>
        <button className="popover__item" data-menu-item onClick={onTemplates}>
          <LayoutTemplate size={16} /> Из шаблона
        </button>
        <button className="popover__item" data-menu-item onClick={onOpenDocx}>
          <Upload size={16} /> Открыть .docx
          <span className="kbd">Ctrl+O</span>
        </button>
        <div className="popover__sep" />
        <button className="popover__item" data-menu-item onClick={onSaveDocx}>
          <Download size={16} /> Скачать .docx
          <span className="kbd">Ctrl+S</span>
        </button>
        <button className="popover__item" data-menu-item onClick={onExportHtml}>
          <FileCode2 size={16} /> Экспорт в HTML
        </button>
        <button className="popover__item" data-menu-item onClick={onExportSelection}>
          <Scissors size={16} /> Скачать выделенное
        </button>
        <button className="popover__item" data-menu-item onClick={onHistory}>
          <History size={16} /> История версий
        </button>
        <button className="popover__item" data-menu-item onClick={onSettings}>
          <Settings size={16} /> Шрифт по умолчанию
        </button>
        <button className="popover__item" data-menu-item onClick={onHeaders}>
          <PanelTop size={16} /> Колонтитулы
        </button>
        <button className="popover__item" data-menu-item onClick={onPrint}>
          <Printer size={16} /> Печать или PDF
          <span className="kbd">Ctrl+P</span>
        </button>
        <div className="popover__sep" />
        <button className="popover__item" data-menu-item onClick={onExportBackup}>
          <Archive size={16} /> Скачать резервную копию
        </button>
        <button className="popover__item" data-menu-item onClick={onRestoreBackup}>
          <ArchiveRestore size={16} /> Восстановить из копии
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
          {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
        </button>
        <button className="btn btn--primary" onClick={onSaveDocx} title="Скачать документ в формате .docx">
          <Download size={16} />
          <span className="btn__label">Скачать .docx</span>
        </button>
      </div>
    </header>
  );
}
