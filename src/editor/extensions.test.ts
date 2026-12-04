import { Editor } from '@tiptap/core';
import { CellSelection } from '@tiptap/pm/tables';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { buildExtensions } from './extensions';

let editor: Editor | null = null;

function mount(content = '<p></p>'): Editor {
  editor = new Editor({
    element: document.createElement('div'),
    extensions: buildExtensions(),
    content,
  });
  return editor;
}

function textOf(instance: Editor): string {
  const json = instance.getJSON();
  const parts: string[] = [];
  const walk = (node: unknown) => {
    if (!node || typeof node !== 'object') return;
    const n = node as { text?: string; content?: unknown[] };
    if (typeof n.text === 'string') parts.push(n.text);
    n.content?.forEach(walk);
  };
  walk(json);
  return parts.join(' ');
}

function findNode(instance: Editor, type: string): boolean {
  let found = false;
  instance.state.doc.descendants((node) => {
    if (node.type.name === type) found = true;
  });
  return found;
}

describe('редактор: расширения и команды', () => {
  afterEach(() => {
    editor?.destroy();
    editor = null;
  });

  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('монтируется с пустым документом', () => {
    const e = mount();
    expect(e.getJSON()).toMatchObject({
      type: 'doc',
      content: [{ type: 'paragraph' }],
    });
  });

  it('принимает текст и возвращает его в JSON', () => {
    const e = mount('<p>Привет, мир</p>');
    expect(textOf(e)).toBe('Привет, мир');
  });

  it('включает жирный, курсив и подчёркивание', () => {
    const e = mount('<p>текст</p>');
    e.commands.selectAll();
    e.chain().focus().toggleBold().toggleItalic().toggleUnderline().run();

    const marks = JSON.stringify(e.getJSON());
    expect(marks).toContain('"bold"');
    expect(marks).toContain('"italic"');
    expect(marks).toContain('"underline"');
  });

  it('ставит заголовки и выравнивание', () => {
    const e = mount('<p>Заголовок</p>');
    e.chain().focus().setHeading({ level: 1 }).setTextAlign('center').run();

    const json = e.getJSON();
    expect(json.content?.[0]).toMatchObject({
      type: 'heading',
      attrs: expect.objectContaining({ level: 1, textAlign: 'center' }),
    });
  });

  it('создаёт маркированный и нумерованный списки', () => {
    const e = mount('<p>пункт</p>');
    e.chain().focus().toggleBulletList().run();
    expect(e.getJSON().content?.[0]?.type).toBe('bulletList');

    e.chain().focus().toggleBulletList().toggleOrderedList().run();
    expect(e.getJSON().content?.[0]?.type).toBe('orderedList');
  });

  it('вставляет строку выше и выделяет строку/колонку', () => {
    const e = mount('<p></p>');
    e.chain().focus().insertTable({ rows: 2, cols: 2, withHeaderRow: false }).run();

    expect(e.chain().focus().addRowBefore().run()).toBe(true);
    const table = e.getJSON().content?.find((node) => node.type === 'table');
    expect(table?.content).toHaveLength(3);

    expect(e.commands.selectRow()).toBe(true);
    const rowSelection = e.state.selection as CellSelection;
    expect(rowSelection).toBeInstanceOf(CellSelection);
    expect(rowSelection.isRowSelection()).toBe(true);

    expect(e.commands.selectColumn()).toBe(true);
    const columnSelection = e.state.selection as CellSelection;
    expect(columnSelection.isColSelection()).toBe(true);
  });

  it('вставляет таблицу с шапкой', () => {
    const e = mount('<p></p>');
    e.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();

    expect(findNode(e, 'table')).toBe(true);
    expect(findNode(e, 'tableHeader')).toBe(true);
    const table = e.getJSON().content?.find((node) => node.type === 'table');
    expect(table?.content).toHaveLength(3);
  });

  it('вставляет разрыв страницы', () => {
    const e = mount('<p>Начало</p>');
    e.commands.insertContent({ type: 'pageBreak' });
    expect(findNode(e, 'pageBreak')).toBe(true);
  });

  it('поддерживает изображения и ссылки', () => {
    const e = mount('<p>Подпись</p>');
    e.chain().focus().setImage({ src: 'data:image/png;base64,AAA', alt: 'схема' }).run();
    e.commands.insertContent({
      type: 'paragraph',
      content: [
        {
          type: 'text',
          text: 'ссылка',
          marks: [{ type: 'link', attrs: { href: 'https://example.com' } }],
        },
      ],
    });

    expect(findNode(e, 'image')).toBe(true);
    expect(e.view.dom.querySelector('.image-node img')).not.toBeNull();
    expect(JSON.stringify(e.getJSON())).toContain('https://example.com');
  });

  it('считает слова и символы', () => {
    const e = mount('<p>Раз два три</p>');
    expect(e.storage.characterCount.words()).toBe(3);
    expect(e.storage.characterCount.characters()).toBe(11);
  });

  it('применяет цвет, размер и гарнитуру текста', () => {
    const e = mount('<p>окрашено</p>');
    e.commands.selectAll();
    e.chain().focus().setColor('#c0392b').setFontSize('18pt').setFontFamily('Georgia').run();

    const html = e.getHTML();
    expect(html).toMatch(/color: (#c0392b|rgb\(192, 57, 43\))/);
    expect(html).toContain('font-size: 18pt');
    expect(html).toContain('Georgia');
  });

  it('ставит и снимает межстрочный интервал', () => {
    const e = mount('<p>абзац</p>');
    e.chain().focus().setLineHeight('1.5').run();

    expect(e.getJSON().content?.[0]?.attrs?.lineHeight).toBe('1.5');
    expect(e.getHTML()).toContain('line-height: 1.5');

    e.chain().focus().setLineHeight('').run();
    expect(e.getJSON().content?.[0]?.attrs?.lineHeight).toBeNull();
  });

  it('делает отступ абзаца', () => {
    const e = mount('<p>абзац</p>');
    e.chain().focus().increaseIndent().run();
    expect(e.getJSON().content?.[0]?.attrs?.indent).toBe(1);
    e.chain().focus().decreaseIndent().run();
    expect(e.getJSON().content?.[0]?.attrs?.indent).toBe(0);
  });
});
