import { describe, expect, it } from 'vitest';
import { countWords } from './text';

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
