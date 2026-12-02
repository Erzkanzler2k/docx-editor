import { describe, expect, it } from 'vitest';
import type { DocRecord } from '../store/documents';
import { buildBackup, parseBackup } from './backup';

const content = (text: string) => ({
  type: 'doc',
  content: [{ type: 'paragraph', content: [{ type: 'text', text }] }],
});

const records: DocRecord[] = [
  { id: 'a', title: 'Письмо', content: content('Привет'), createdAt: 1, updatedAt: 2 },
  { id: 'b', title: 'Отчёт', content: content('Квартал'), createdAt: 3, updatedAt: 4 },
];

describe('резервная копия', () => {
  it('собирает копию с версией и документами', () => {
    const backup = buildBackup(records, Date.parse('2026-12-02T10:00:00Z'));
    expect(backup.app).toBe('docflow');
    expect(backup.version).toBe(1);
    expect(backup.exportedAt).toBe('2026-12-02T10:00:00.000Z');
    expect(backup.documents).toHaveLength(2);
    expect(backup.documents[0]?.title).toBe('Письмо');
    expect(backup.documents[0]?.content).toEqual(content('Привет'));
  });

  it('переживает сериализацию и разбор без потерь', () => {
    const backup = buildBackup(records);
    const parsed = parseBackup(JSON.stringify(backup));
    expect(parsed.map((doc) => doc.title)).toEqual(['Письмо', 'Отчёт']);
    expect(parsed[1]?.content).toEqual(content('Квартал'));
  });

  it('отклоняет мусор и чужие файлы', () => {
    expect(() => parseBackup('не json')).toThrow(/JSON/);
    expect(() => parseBackup('{"hello":1}')).toThrow(/DocFlow/);
    expect(() => parseBackup('{"app":"docflow","version":1,"documents":[]}')).toThrow(/нет документов/);
    expect(() =>
      parseBackup('{"app":"docflow","version":99,"documents":[{"title":"x","content":{"type":"doc"}}]}'),
    ).toThrow(/версия/);
  });

  it('отклоняет повреждённый документ и подрезает длинный заголовок', () => {
    expect(() =>
      parseBackup('{"app":"docflow","version":1,"documents":[{"title":"x","content":{"type":"paragraph"}}]}'),
    ).toThrow(/повреждён/);

    const longTitle = 'я'.repeat(300);
    const parsed = parseBackup(
      JSON.stringify({
        app: 'docflow',
        version: 1,
        documents: [{ title: longTitle, content: { type: 'doc', content: [] } }],
      }),
    );
    expect(parsed[0]?.title).toHaveLength(120);
  });
});
