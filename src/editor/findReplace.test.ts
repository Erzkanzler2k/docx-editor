import { Editor } from '@tiptap/core';
import { afterEach, describe, expect, it } from 'vitest';
import { buildExtensions } from './extensions';
import { FindReplaceKey, findTextMatches } from './findReplace';

let editor: Editor | null = null;

function mount(html: string): Editor {
  editor = new Editor({
    element: document.createElement('div'),
    extensions: buildExtensions(),
    content: html,
  });
  return editor;
}

const searchState = (instance: Editor) => FindReplaceKey.getState(instance.state);

describe('поиск: чистая функция матчинга', () => {
  it('находит все вхождения, включая пересекающиеся по смыслу', () => {
    const matches = findTextMatches('мама мыла раму', 'ма', false);
    expect(matches.map((m) => [m.start, m.end])).toEqual([
      [0, 2],
      [2, 4],
    ]);
  });

  it('учитывает регистр по флагу', () => {
    expect(findTextMatches('Кот кот КОТ', 'кот', false)).toHaveLength(3);
    expect(findTextMatches('Кот кот КОТ', 'кот', true)).toHaveLength(1);
  });

  it('не находит пустую строку и уважает спецсимволы', () => {
    expect(findTextMatches('a.b c', '', false)).toHaveLength(0);
    expect(findTextMatches('a.b c', '.', false)).toHaveLength(1);
    expect(findTextMatches('a+b', '+', false)).toHaveLength(1);
  });
});

describe('поиск и замена в документе', () => {
  afterEach(() => {
    editor?.destroy();
    editor = null;
  });

  it('собирает совпадения по всему документу', () => {
    const e = mount('<p>кот и кит</p><p>ещё кот</p>');
    e.commands.setSearchQuery('кот');

    expect(searchState(e)?.matches).toHaveLength(2);
  });

  it('переходит к следующему совпадению по кругу', () => {
    const e = mount('<p>кот и кот</p>');
    e.commands.setSearchQuery('кот');

    expect(searchState(e)?.currentIndex).toBe(-1);
    e.commands.findNext();
    expect(searchState(e)?.currentIndex).toBe(0);
    e.commands.findNext();
    expect(searchState(e)?.currentIndex).toBe(1);
    e.commands.findNext();
    expect(searchState(e)?.currentIndex).toBe(0);
    e.commands.findPrev();
    expect(searchState(e)?.currentIndex).toBe(1);
  });

  it('заменяет текущее совпадение', () => {
    const e = mount('<p>кот и кот</p>');
    e.commands.setSearchQuery('кот');
    e.commands.findNext();
    e.commands.replaceCurrent('пёс');

    expect(e.getText()).toBe('пёс и кот');
    expect(searchState(e)?.matches).toHaveLength(1);
  });

  it('заменяет все совпадения', () => {
    const e = mount('<p>кот и кот</p><p>кот</p>');
    e.commands.setSearchQuery('кот');
    e.commands.replaceAll('пёс');

    expect(e.getText().replace(/\s+/g, ' ').trim()).toBe('пёс и пёс пёс');
    expect(searchState(e)?.matches).toHaveLength(0);
  });

  it('очищает поиск', () => {
    const e = mount('<p>кот</p>');
    e.commands.setSearchQuery('кот');
    e.commands.clearSearch();
    expect(searchState(e)?.query).toBe('');
    expect(searchState(e)?.matches).toHaveLength(0);
  });
});
