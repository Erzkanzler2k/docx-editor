import {
  Copy,
  FileText,
  LayoutTemplate,
  MoreHorizontal,
  Pencil,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { DocRecord } from '../store/documents';
import { formatRelative } from '../lib/utils';
import { documentText, excerptAround } from '../lib/text';
import { Dropdown } from './Dropdown';

interface SidebarProps {
  documents: DocRecord[];
  currentId: string | null;
  search: string;
  onSearchChange: (value: string) => void;
  onSelect: (id: string, query?: string) => void;
  onCreate: () => void;
  onTemplates: () => void;
  onImport: () => void;
  onRename: (doc: DocRecord) => void;
  onDuplicate: (doc: DocRecord) => void;
  onDelete: (doc: DocRecord) => void;
  open: boolean;
  onClose: () => void;
}

export function Sidebar({
  documents,
  currentId,
  search,
  onSearchChange,
  onSelect,
  onCreate,
  onTemplates,
  onImport,
  onRename,
  onDuplicate,
  onDelete,
  open,
  onClose,
}: SidebarProps) {
  const query = search.trim().toLowerCase();
  const visible = documents
    .map((doc) => {
      const titleMatch = doc.title.toLowerCase().includes(query);
      const text = query ? documentText(doc.content) : '';
      const contentMatch = query ? text.toLowerCase().includes(query) : false;
      return {
        doc,
        matched: !query || titleMatch || contentMatch,
        snippet: contentMatch && !titleMatch ? excerptAround(text, search.trim()) : '',
      };
    })
    .filter((item) => item.matched);

  return (
    <>
      {open ? <div className="sidebar-backdrop" onClick={onClose} aria-hidden="true" /> : null}
      <aside className="sidebar" data-open={open} aria-label="Мои документы">
        <div className="sidebar__head">
          <span className="sidebar__title">Документы · {documents.length}</span>
          <div style={{ display: 'flex', gap: 2 }}>
            <button className="icon-btn" onClick={onImport} title="Открыть .docx" aria-label="Открыть .docx">
              <Upload size={16} />
            </button>
            <button className="icon-btn" onClick={onTemplates} title="Шаблоны" aria-label="Шаблоны">
              <LayoutTemplate size={16} />
            </button>
            <button className="icon-btn" onClick={onCreate} title="Новый документ" aria-label="Новый документ">
              <Plus size={16} />
            </button>
            <button
              className="icon-btn sidebar__close"
              onClick={onClose}
              aria-label="Скрыть список"
              title="Скрыть"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="sidebar__search">
          <input
            className="search-input"
            type="search"
            placeholder="Найти документ…"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            aria-label="Поиск по документам"
          />
        </div>

        <div className="doc-list">
          {visible.length === 0 ? (
            <p className="doc-list__empty">
              {query ? 'Ничего не найдено' : 'Пока нет документов. Создайте первый.'}
            </p>
          ) : (
            visible.map(({ doc, snippet }) => (
              <div className="doc-item-wrap" key={doc.id}>
                <button
                  className="doc-item"
                  aria-current={doc.id === currentId}
                  onClick={() => onSelect(doc.id, query || undefined)}
                >
                  <FileText size={16} className="doc-item__icon" aria-hidden="true" />
                  <span className="doc-item__name">{doc.title}</span>
                  {snippet ? (
                    <span className="doc-item__snippet">{snippet}</span>
                  ) : (
                    <span className="doc-item__meta">изменён {formatRelative(doc.updatedAt)}</span>
                  )}
                </button>
                <div className="doc-item__actions">
                  <Dropdown
                    align="right"
                    ariaLabel={`Действия с документом ${doc.title}`}
                    trigger={
                      <button className="icon-btn" aria-label={`Действия: ${doc.title}`}>
                        <MoreHorizontal size={16} />
                      </button>
                    }
                  >
                    <button className="popover__item" data-menu-item onClick={() => onRename(doc)}>
                      <Pencil size={16} /> Переименовать
                    </button>
                    <button className="popover__item" data-menu-item onClick={() => onDuplicate(doc)}>
                      <Copy size={16} /> Дублировать
                    </button>
                    <div className="popover__sep" />
                    <button
                      className="popover__item popover__item--danger"
                      data-menu-item
                      onClick={() => onDelete(doc)}
                    >
                      <Trash2 size={16} /> Удалить
                    </button>
                  </Dropdown>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="sidebar__foot">
          Документы хранятся только в этом браузере. Текст не отправляется на сервер.
        </div>
      </aside>
    </>
  );
}
