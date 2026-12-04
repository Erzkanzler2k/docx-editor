import { describe, expect, it } from 'vitest';
import {
  DEFAULT_HEADER_SETTINGS,
  loadHeaderSettings,
  normalizeHeaderSettings,
  saveHeaderSettings,
} from './headers';

function memoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => void map.set(key, value),
  };
}

describe('колонтитулы', () => {
  it('нормализует испорченные значения', () => {
    expect(normalizeHeaderSettings(null)).toEqual(DEFAULT_HEADER_SETTINGS);
    expect(normalizeHeaderSettings({ header: 42, footer: 'x', pageNumbers: 'да' })).toEqual({
      header: '',
      footer: 'x',
      pageNumbers: false,
    });
  });

  it('обрезает слишком длинный текст', () => {
    expect(normalizeHeaderSettings({ header: 'я'.repeat(500) }).header).toHaveLength(200);
  });

  it('сохраняет и читает настройки по документу', () => {
    const storage = memoryStorage();
    saveHeaderSettings('doc-1', { header: 'Отчёт', footer: 'ООО', pageNumbers: true }, storage);
    expect(loadHeaderSettings('doc-1', storage)).toEqual({
      header: 'Отчёт',
      footer: 'ООО',
      pageNumbers: true,
    });
    expect(loadHeaderSettings('doc-2', storage)).toEqual(DEFAULT_HEADER_SETTINGS);
  });

  it('переживает битый JSON', () => {
    const storage = memoryStorage();
    storage.setItem('docflow:header:doc-3', '{не json');
    expect(loadHeaderSettings('doc-3', storage)).toEqual(DEFAULT_HEADER_SETTINGS);
  });
});
