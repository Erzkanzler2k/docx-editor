import { describe, expect, it } from 'vitest';
import { countWords, documentText, excerptAround, transformCase } from './text';

describe('подсчёт слов', () => {
  it('считает русский текст', () => {
    expect(countWords('Раз два три')).toBe(3);
  });

  it('игнорирует лишние пробелы и переводы строк', () => {
    expect(countWords('  один \n\n два\tтри  ')).toBe(3);
  });

  it('возвращает 0 для пустой строки', () => {
    expect(countWords('')).toBe(0);
    expect(countWords('   \n ')).toBe(0);
  });

  it('не считает знаки препинания словами', () => {
    expect(countWords('Привет, мир!')).toBe(2);
  });
});


describe('текст документа', () => {
  const doc = {
    type: 'doc',
    content: [
      { type: 'heading', content: [{ type: 'text', text: 'Отчёт' }] },
      {
        type: 'paragraph',
        content: [
          { type: 'text', text: 'Выручка выросла ' },
          { type: 'text', text: 'на 18%', marks: [{ type: 'bold' }] },
        ],
      },
      {
        type: 'table',
        content: [
          {
            type: 'tableRow',
            content: [{ type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Москва' }] }] }],
          },
        ],
      },
    ],
  };

  it('собирает текст из заголовков, абзацев и таблиц', () => {
    expect(documentText(doc)).toBe('Отчёт Выручка выросла на 18% Москва');
  });

  it('обрезает фрагмент вокруг совпадения', () => {
    const text = 'Начало документа. Здесь написано про выручку и рост. Конец.';
    const excerpt = excerptAround(text, 'выручку', 10);
    expect(excerpt).toContain('выручку');
    expect(excerpt.startsWith('…')).toBe(true);
    expect(excerpt.endsWith('…')).toBe(true);
  });

  it('возвращает начало текста, если совпадения нет', () => {
    expect(excerptAround('Короткий текст', 'нет', 20)).toBe('Короткий текст');
  });
});


describe('регистр текста', () => {
  it('делает верхний и нижний регистр', () => {
    expect(transformCase('Привет мир', 'upper')).toBe('ПРИВЕТ МИР');
    expect(transformCase('ПРИВЕТ МИР', 'lower')).toBe('привет мир');
  });

  it('делает заглавной только первую букву', () => {
    expect(transformCase('привет мир', 'title')).toBe('Привет мир');
    expect(transformCase('ПРИВЕТ МИР', 'title')).toBe('Привет мир');
  });

  it('сохраняет пробелы и пустые строки', () => {
    expect(transformCase('  привет  мир  ', 'title')).toBe('  Привет  мир  ');
  });
});
