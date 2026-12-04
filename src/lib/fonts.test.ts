import { describe, expect, it } from 'vitest';
import { DEFAULT_DOC_DEFAULTS, parseDocDefaults, ptToPx } from './fonts';

describe('настройки шрифта', () => {
  it('переводит пункты в пиксели', () => {
    expect(ptToPx(11)).toBe(14.67);
    expect(ptToPx(12)).toBe(16);
  });

  it('возвращает значения по умолчанию для пустого ввода', () => {
    expect(parseDocDefaults(null)).toEqual(DEFAULT_DOC_DEFAULTS);
  });

  it('читает корректные настройки', () => {
    expect(parseDocDefaults('{"fontFamily":"Georgia","fontSizePt":14}')).toEqual({
      fontFamily: 'Georgia',
      fontSizePt: 14,
    });
  });

  it('чинит испорченные значения', () => {
    expect(parseDocDefaults('не json')).toEqual(DEFAULT_DOC_DEFAULTS);
    expect(parseDocDefaults('{"fontFamily":"   ","fontSizePt":500}')).toEqual(
      DEFAULT_DOC_DEFAULTS,
    );
    expect(parseDocDefaults('{"fontFamily":"Arial","fontSizePt":"abc"}')).toEqual({
      fontFamily: 'Arial',
      fontSizePt: DEFAULT_DOC_DEFAULTS.fontSizePt,
    });
  });
});
