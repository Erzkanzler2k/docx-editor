import { describe, expect, it } from 'vitest';
import { matchShortcut } from './shortcuts';

const base = { ctrlKey: true };

describe('горячие клавиши Word', () => {
  it('файловые команды', () => {
    expect(matchShortcut({ ...base, key: 'f' })).toBe('find');
    expect(matchShortcut({ ...base, key: 's' })).toBe('save');
    expect(matchShortcut({ ...base, key: 'o' })).toBe('open');
    expect(matchShortcut({ ...base, key: 'k' })).toBe('link');
  });

  it('разрыв страницы', () => {
    expect(matchShortcut({ ...base, key: 'Enter' })).toBe('pageBreak');
  });

  it('заголовки по кодам клавиш, а не по символам', () => {
    expect(matchShortcut({ ...base, shiftKey: true, key: '!', code: 'Digit1' })).toBe('h1');
    expect(matchShortcut({ ...base, shiftKey: true, key: '@', code: 'Digit2' })).toBe('h2');
    expect(matchShortcut({ ...base, shiftKey: true, key: '#', code: 'Digit3' })).toBe('h3');
    expect(matchShortcut({ ...base, shiftKey: true, key: '$', code: 'Digit4' })).toBe('h4');
    expect(matchShortcut({ ...base, key: '0', code: 'Digit0' })).toBe('paragraph');
  });

  it('списки и выравнивание', () => {
    expect(matchShortcut({ ...base, shiftKey: true, key: '7', code: 'Digit7' })).toBe('orderedList');
    expect(matchShortcut({ ...base, shiftKey: true, key: '8', code: 'Digit8' })).toBe('bulletList');
    expect(matchShortcut({ ...base, key: 'e' })).toBe('alignCenter');
    expect(matchShortcut({ ...base, key: 'l' })).toBe('alignLeft');
    expect(matchShortcut({ ...base, key: 'r' })).toBe('alignRight');
    expect(matchShortcut({ ...base, key: 'j' })).toBe('alignJustify');
  });

  it('работает и с Cmd на macOS', () => {
    expect(matchShortcut({ metaKey: true, key: 's' })).toBe('save');
    expect(matchShortcut({ metaKey: true, shiftKey: true, key: '!', code: 'Digit1' })).toBe('h1');
  });

  it('не перехватывает лишнее', () => {
    expect(matchShortcut({ key: 's' })).toBeNull();
    expect(matchShortcut({ ...base, altKey: true, key: 's' })).toBeNull();
    expect(matchShortcut({ ...base, key: 'q' })).toBeNull();
    expect(matchShortcut({ ...base, shiftKey: true, key: '9', code: 'Digit9' })).toBeNull();
  });
});
