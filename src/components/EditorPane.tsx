import type { CSSProperties } from 'react';
import type { Editor } from '@tiptap/core';
import { EditorContent } from '@tiptap/react';
import { ImageIcon } from 'lucide-react';
import { PAGE_PRESETS, pageWidth, type MarginPreset, type Orientation } from '../lib/page';
import { ptToPx, type DocDefaults } from '../lib/fonts';
import type { HeaderSettings } from '../lib/headers';

export type { MarginPreset };

const IMAGE_WIDTHS = [
  { label: '25%', value: '25%' },
  { label: '50%', value: '50%' },
  { label: '75%', value: '75%' },
  { label: '100%', value: '100%' },
];

interface EditorPaneProps {
  editor: Editor;
  zoom: number;
  margins: MarginPreset;
  orientation: Orientation;
  defaults: DocDefaults;
  headers: HeaderSettings;
  onEditAlt: () => void;
}

export function EditorPane({
  editor,
  zoom,
  margins,
  orientation,
  defaults,
  headers,
  onEditAlt,
}: EditorPaneProps) {
  const imageActive = editor.isActive('image');
  const imageWidth = String(editor.getAttributes('image').width ?? '');

  const style = {
    '--zoom': zoom,
    '--page-pad': PAGE_PRESETS[margins].padding,
    '--page-w': `${pageWidth(orientation)}px`,
    '--page-h': orientation === 'landscape' ? '794px' : '1123px',
    '--doc-font': defaults.fontFamily,
    '--doc-size': `${ptToPx(defaults.fontSizePt)}px`,
  } as CSSProperties;

  return (
    <main className="canvas" style={style}>
      {headers.header ? (
        <div className="print-header" aria-hidden="true">
          {headers.header}
        </div>
      ) : null}
      {headers.footer ? (
        <div className="print-footer" aria-hidden="true">
          {headers.footer}
        </div>
      ) : null}
      {imageActive ? (
        <div className="image-bar" role="toolbar" aria-label="Размер изображения">
          <ImageIcon size={16} />
          <span>Ширина:</span>
          {IMAGE_WIDTHS.map((preset) => (
            <button
              key={preset.value}
              className="image-bar__btn"
              aria-pressed={imageWidth === preset.value}
              onClick={() =>
                editor.chain().focus().updateAttributes('image', { width: preset.value }).run()
              }
            >
              {preset.label}
            </button>
          ))}
          <button
            className="image-bar__btn"
            onClick={() => editor.chain().focus().updateAttributes('image', { width: null }).run()}
          >
            Сбросить
          </button>
          <button className="image-bar__btn" onClick={onEditAlt}>
            Alt-текст
          </button>
          <button
            className="image-bar__btn"
            onClick={() => editor.chain().focus().deleteSelection().run()}
          >
            Удалить
          </button>
        </div>
      ) : null}

      <div className="page-shell">
        <div className="page">
          <EditorContent editor={editor} />
        </div>
      </div>

      <p className="canvas__hint">
        A4 · автосохранение в браузере · Ctrl+F — поиск, Ctrl+S — скачать .docx
      </p>
    </main>
  );
}
