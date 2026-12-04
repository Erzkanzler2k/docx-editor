import { Editor } from '@tiptap/core';
import { afterEach, describe, expect, it } from 'vitest';
import { buildExtensions } from './extensions';
import { FindReplaceKey, findTextMatches, isValidRegex } from './findReplace';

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

  it('ищет только целые слова, когда включён режим', () => {
    expect(findTextMatches('кот котик кот', 'кот', false, true)).toHaveLength(2);
    expect(findTextMatches('кот котик кот', 'кот', false, false)).toHaveLength(3);
    expect(findTextMatches('кот, кот.', 'кот', false, true)).toHaveLength(2);
    expect(findTextMatches('коты', 'кот', false, true)).toHaveLength(0);
  });

  it('ищет по регулярному выражению и не падает на ошибке', () => {
    expect(findTextMatches('кот 123 и 456', '\\d+', false, false, true)).toHaveLength(2);
    expect(findTextMatches('кот 123', '(', false, false, true)).toHaveLength(0);
    expect(isValidRegex('\\d+')).toBe(true);
    expect(isValidRegex('(')).toBe(false);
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

  it('находит фразу, разбитую форматированием', () => {
    const e = mount('<p>кот <strong>и</strong> кот</p>');
    e.commands.setSearchQuery('кот и');
    expect(searchState(e)?.matches).toHaveLength(1);

    const match = searchState(e)?.matches[0];
    expect(e.state.doc.textBetween(match!.from, match!.to)).toBe('кот и');
  });

  it('не ищет через границу абзацев', () => {
    const e = mount('<p>кот</p><p>кот</p>');
    e.commands.setSearchQuery('кот кот');
    expect(searchState(e)?.matches).toHaveLength(0);
  });

  it('заменяет фразу через границы форматирования', () => {
    const e = mount('<p>кот <em>и</em> кот</p>');
    e.commands.setSearchQuery('кот и');
    e.commands.replaceAll('пёс');
    expect(e.getText().replace(/\s+/g, ' ').trim()).toBe('пёс кот');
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

  it('подставляет группы регулярки при замене', () => {
    const e = mount('<p>ivan@mail и anna@work</p>');
    e.commands.setSearchQuery('(\\w+)@(\\w+)', false, false, true);
    e.commands.replaceAll('$2@$1');
    expect(e.getText()).toBe('mail@ivan и work@anna');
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
