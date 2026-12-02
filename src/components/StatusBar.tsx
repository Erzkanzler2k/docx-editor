import { FileText, Hash, Type } from 'lucide-react';
import { formatNumber, plural } from '../lib/utils';
import type { SaveState } from './AppBar';

interface StatusBarProps {
  words: number;
  characters: number;
  selectionWords: number;
  pages: number;
  zoom: number;
  onZoomChange: (value: number) => void;
  saveState: SaveState;
}

export function StatusBar({
  words,
  characters,
  selectionWords,
  pages,
  zoom,
  onZoomChange,
  saveState,
}: StatusBarProps) {
  return (
    <footer className="statusbar">
      <span className="statusbar__item" title="Приблизительное число страниц">
        <FileText size={16} />
        {pages} {plural(pages, 'страница', 'страницы', 'страниц')}
      </span>
      <span className="statusbar__sep" aria-hidden="true" />
      <span className="statusbar__item" title="Количество слов">
        <Type size={16} />
        {formatNumber(words)} {plural(words, 'слово', 'слова', 'слов')}
      </span>
      {selectionWords > 0 ? (
        <>
          <span className="statusbar__sep" aria-hidden="true" />
          <span className="statusbar__item" title="Слов в выделении">
            Выделено: {formatNumber(selectionWords)}
          </span>
        </>
      ) : null}
      <span className="statusbar__sep statusbar__hide-sm" aria-hidden="true" />
      <span className="statusbar__item statusbar__hide-sm" title="Количество символов">
        <Hash size={16} />
        {formatNumber(characters)} {plural(characters, 'символ', 'символа', 'символов')}
      </span>

      <span className="statusbar__spacer" />

      <span className="statusbar__item statusbar__hide-sm">
        {saveState === 'saved' ? 'Автосохранение включено' : 'Сохранение в браузере'}
      </span>
      <span className="statusbar__sep statusbar__hide-sm" aria-hidden="true" />
      <label className="statusbar__item" title="Масштаб документа">
        <span className="sr-only">Масштаб</span>
        <input
          className="statusbar__zoom"
          type="range"
          min={50}
          max={200}
          step={10}
          value={Math.round(zoom * 100)}
          onChange={(event) => onZoomChange(Number(event.target.value) / 100)}
        />
        <span className="statusbar__zoom-value">{Math.round(zoom * 100)}%</span>
      </label>
    </footer>
  );
}
