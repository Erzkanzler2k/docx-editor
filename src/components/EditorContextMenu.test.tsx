import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Editor } from '@tiptap/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildExtensions } from '../editor/extensions';
import { EditorContextMenu } from './EditorContextMenu';

let editor: Editor;

function mountMenu(onFind = vi.fn()) {
  render(
    <EditorContextMenu
      editor={editor}
      onLink={vi.fn()}
      onFind={onFind}
      onError={vi.fn()}
    />,
  );
  return { onFind };
}

describe('контекстное меню редактора', () => {
  beforeEach(() => {
    editor = new Editor({
      element: document.createElement('div'),
      extensions: buildExtensions(),
      content: '<p>Привет мир</p>',
    });
    document.body.appendChild(editor.view.dom);
  });

  afterEach(() => {
    cleanup();
    editor.destroy();
    document.body.innerHTML = '';
  });

  it('открывается по правому клику и включает жирный', async () => {
    const user = userEvent.setup();
    editor.commands.selectAll();
    mountMenu();

    fireEvent.contextMenu(editor.view.dom, { clientX: 120, clientY: 80 });
    const menu = await screen.findByRole('menu');

    await user.click(within(menu).getByRole('menuitem', { name: /^Полужирный/ }));

    expect(JSON.stringify(editor.getJSON())).toContain('"bold"');
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('передаёт выделенный текст в поиск', async () => {
    const user = userEvent.setup();
    editor.commands.selectAll();
    const { onFind } = mountMenu();

    fireEvent.contextMenu(editor.view.dom, { clientX: 60, clientY: 40 });
    const menu = await screen.findByRole('menu');
    await user.click(within(menu).getByRole('menuitem', { name: /^Найти в документе/ }));

    expect(onFind).toHaveBeenCalledWith('Привет мир');
  });

  it('меняет регистр выделенного текста', async () => {
    const user = userEvent.setup();
    editor.commands.selectAll();
    mountMenu();
    fireEvent.contextMenu(editor.view.dom, { clientX: 50, clientY: 50 });
    const menu = await screen.findByRole('menu');

    await user.click(within(menu).getByRole('menuitem', { name: 'ВСЕ ПРОПИСНЫЕ' }));
    expect(editor.getText()).toBe('ПРИВЕТ МИР');
  });

  it('увеличивает размер шрифта и выравнивает по центру', async () => {
    const user = userEvent.setup();
    editor.commands.selectAll();
    mountMenu();
    fireEvent.contextMenu(editor.view.dom, { clientX: 50, clientY: 50 });
    let menu = await screen.findByRole('menu');
    await user.click(within(menu).getByRole('menuitem', { name: 'Увеличить размер шрифта' }));

    expect(editor.getHTML()).toContain('font-size: 12pt');

    editor.commands.selectAll();
    fireEvent.contextMenu(editor.view.dom, { clientX: 50, clientY: 50 });
    menu = await screen.findByRole('menu');
    await user.click(within(menu).getByRole('menuitem', { name: 'По центру' }));

    expect(editor.getJSON().content?.[0]?.attrs?.textAlign).toBe('center');
  });

  it('открывает поиск в интернете по выделению', async () => {
    const user = userEvent.setup();
    const open = vi.spyOn(window, 'open').mockImplementation(() => null);
    editor.commands.selectAll();
    mountMenu();
    fireEvent.contextMenu(editor.view.dom, { clientX: 50, clientY: 50 });
    const menu = await screen.findByRole('menu');

    await user.click(within(menu).getByRole('menuitem', { name: 'Найти в интернете' }));
    expect(open).toHaveBeenCalledWith(
      expect.stringContaining('yandex.ru/search/?text=%D0%9F%D1%80%D0%B8%D0%B2%D0%B5%D1%82'),
      '_blank',
      'noopener,noreferrer',
    );
    open.mockRestore();
  });

  it('без выделения вырезание и копирование недоступны', async () => {
    editor.commands.setTextSelection(3);
    mountMenu();

    fireEvent.contextMenu(editor.view.dom, { clientX: 40, clientY: 40 });
    const menu = await screen.findByRole('menu');

    expect(within(menu).getByRole('menuitem', { name: /^Вырезать/ })).toBeDisabled();
    expect(within(menu).getByRole('menuitem', { name: /^Копировать/ })).toBeDisabled();
    expect(within(menu).getByRole('menuitem', { name: 'Вставить' })).toBeEnabled();
  });
});
