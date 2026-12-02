import type { CSSProperties } from 'react';
import type { Editor } from '@tiptap/core';
import { EditorContent } from '@tiptap/react';
import { ImageIcon } from 'lucide-react';

export type MarginPreset = 'normal' | 'narrow' | 'wide';

const PAGE_PADDING: Record<MarginPreset, string> = {
  normal: '80px 88px',
  narrow: '52px 52px',
  wide: '96px 132px',
};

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
}

export function EditorPane({ editor, zoom, margins }: EditorPaneProps) {
  const imageActive = editor.isActive('image');
  const imageWidth = String(editor.getAttributes('image').width ?? '');

  const style = {
    '--zoom': zoom,
    '--page-pad': PAGE_PADDING[margins],
  } as CSSProperties;

  return (
    <main className="canvas">
      {imageActive ? (
        <div className="image-bar" role="toolbar" aria-label="Размер изображения">
          <ImageIcon size={14} />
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
          <button
            className="image-bar__btn"
            onClick={() => editor.chain().focus().deleteSelection().run()}
          >
            Удалить
          </button>
        </div>
      ) : null}

      <div className="page-shell">
        <div className="page" style={style}>
          <EditorContent editor={editor} />
        </div>
      </div>

      <p className="canvas__hint">
        A4 · автосохранение в браузере · Ctrl+F — поиск, Ctrl+S — скачать .docx
      </p>
    </main>
  );
}
