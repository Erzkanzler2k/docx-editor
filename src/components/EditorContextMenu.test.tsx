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

  it('без выделения вырезание и копирование недоступны', async () => {
    editor.commands.setTextSelection(3);
    mountMenu();

    fireEvent.contextMenu(editor.view.dom, { clientX: 40, clientY: 40 });
    const menu = await screen.findByRole('menu');

    expect(within(menu).getByRole('menuitem', { name: /^Вырезать/ })).toBeDisabled();
    expect(within(menu).getByRole('menuitem', { name: /^Копировать/ })).toBeDisabled();
    expect(within(menu).getByRole('menuitem', { name: /^Вставить/ })).toBeEnabled();
  });
});
