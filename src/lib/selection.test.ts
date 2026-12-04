import { Editor } from '@tiptap/core';
import { afterEach, describe, expect, it } from 'vitest';
import { buildExtensions } from '../editor/extensions';
import { selectedContent } from './selection';

let editor: Editor | null = null;

function mount(html: string): Editor {
  editor = new Editor({ element: document.createElement('div'), extensions: buildExtensions(), content: html });
  return editor;
}

function textOf(json: { content?: unknown[] } | null): string {
  const parts: string[] = [];
  const walk = (node: unknown) => {
    const n = node as { text?: string; content?: unknown[] };
    if (n?.text) parts.push(n.text);
    n?.content?.forEach(walk);
  };
  walk(json);
  return parts.join(' ').trim();
}

describe('экспорт выделения', () => {
  afterEach(() => {
    editor?.destroy();
    editor = null;
  });

  it('возвращает null без выделения', () => {
    const e = mount('<p>Текст</p>');
    e.commands.setTextSelection(2);
    expect(selectedContent(e)).toBeNull();
  });

  it('вырезает часть абзаца', () => {
    const e = mount('<p>Первый абзац целиком</p>');
    e.commands.setTextSelection({ from: 1, to: 13 });
    const content = selectedContent(e);
    expect(textOf(content)).toContain('Первый абзац');
    expect(textOf(content)).not.toContain('целиком');
  });

  it('переносит фрагмент через несколько абзацев', () => {
    const e = mount('<p>Первый</p><p>Второй</p><p>Третий</p>');
    e.commands.setTextSelection({ from: 1, to: e.state.doc.content.size - 1 });
    const content = selectedContent(e);
    expect(textOf(content)).toContain('Первый');
    expect(textOf(content)).toContain('Второй');
    expect(textOf(content)).toContain('Третий');
  });
});
