import { useEffect, useRef, useState } from 'react';
import type { Editor } from '@tiptap/core';
import { ChevronDown, ChevronUp, Search, X } from 'lucide-react';
import { FindReplaceKey, isValidRegex } from '../editor/findReplace';
import { useEditorTick } from '../lib/hooks';

interface FindBarProps {
  editor: Editor;
  open: boolean;
  onClose: () => void;
  initialQuery?: string;
}

export function FindBar({ editor, open, onClose, initialQuery }: FindBarProps) {
  const [query, setQuery] = useState('');
  const [replacement, setReplacement] = useState('');
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [wholeWord, setWholeWord] = useState(false);
  const [regex, setRegex] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  useEditorTick(editor);

  const state = FindReplaceKey.getState(editor.state);
  const matches = state?.matches ?? [];
  const current = state?.currentIndex ?? -1;
  const total = matches.length;
  const position = total === 0 ? '0/0' : `${current < 0 ? 1 : current + 1}/${total}`;
  const invalid = regex && query.length > 0 && !isValidRegex(query);

  const close = () => {
    editor.commands.clearSearch();
    onClose();
  };

  useEffect(() => {
    if (!open) return;
    if (initialQuery) setQuery(initialQuery);
    inputRef.current?.focus();
    inputRef.current?.select();
  }, [open, initialQuery]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        editor.commands.clearSearch();
        onClose();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [editor, onClose, open]);

  useEffect(() => {
    editor.commands.setSearchQuery(query, caseSensitive, wholeWord, regex);
  }, [editor, query, caseSensitive, wholeWord, regex]);

  if (!open) return null;

  return (
    <div className="findbar" role="search" aria-label="Поиск и замена">
      <div className="findbar__row">
        <Search size={16} className="findbar__icon" aria-hidden="true" />
        <input
          ref={inputRef}
          className="findbar__input"
          value={query}
          placeholder={regex ? 'Регулярное выражение' : 'Найти в документе'}
          aria-label="Найти"
          aria-invalid={invalid || undefined}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              if (event.shiftKey) editor.commands.findPrev();
              else editor.commands.findNext();
            }
            if (event.key === 'Escape') close();
          }}
        />
        <span
          className={`findbar__count ${invalid ? 'findbar__count--invalid' : ''}`}
          aria-live="polite"
          title={invalid ? 'Неверное регулярное выражение' : undefined}
        >
          {invalid ? '—' : position}
        </span>
        <button
          className="icon-btn"
          onClick={() => editor.commands.findPrev()}
          aria-label="Предыдущее совпадение"
          disabled={total === 0}
        >
          <ChevronUp size={16} />
        </button>
        <button
          className="icon-btn"
          onClick={() => editor.commands.findNext()}
          aria-label="Следующее совпадение"
          disabled={total === 0}
        >
          <ChevronDown size={16} />
        </button>
        <button
          className="findbar__case"
          aria-pressed={regex}
          onClick={() => setRegex((value) => !value)}
          title="Регулярное выражение"
        >
          .*
        </button>
        <button
          className="findbar__case"
          aria-pressed={caseSensitive}
          onClick={() => setCaseSensitive((value) => !value)}
          title="Учитывать регистр"
        >
          Aa
        </button>
        <button
          className="findbar__word"
          aria-pressed={wholeWord}
          onClick={() => setWholeWord((value) => !value)}
          title="Только целые слова"
        >
          Слово
        </button>
        <button className="icon-btn" onClick={close} aria-label="Закрыть поиск">
          <X size={16} />
        </button>
      </div>

      <div className="findbar__row findbar__row--replace">
        <input
          className="findbar__input"
          value={replacement}
          placeholder="Заменить на…"
          aria-label="Заменить на"
          onChange={(event) => setReplacement(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              editor.commands.replaceCurrent(replacement);
            }
            if (event.key === 'Escape') close();
          }}
        />
        <button
          className="btn btn--ghost findbar__replace"
          onClick={() => editor.commands.replaceCurrent(replacement)}
          disabled={total === 0}
        >
          Заменить
        </button>
        <button
          className="btn findbar__replace"
          onClick={() => editor.commands.replaceAll(replacement)}
          disabled={total === 0}
        >
          Все
        </button>
      </div>
    </div>
  );
}
