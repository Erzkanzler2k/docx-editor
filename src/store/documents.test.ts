import { beforeEach, describe, expect, it } from 'vitest';
import {
  __resetDbForTests,
  createDocument,
  deleteDocument,
  duplicateDocument,
  getDocument,
  listDocuments,
  renameDocument,
  saveDocument,
} from './documents';

const doc = (text: string) => ({
  type: 'doc',
  content: [{ type: 'paragraph', content: [{ type: 'text', text }] }],
});

describe('documents storage', () => {
  beforeEach(async () => {
    await __resetDbForTests();
  });

  it('создаёт документ с заголовком по умолчанию и пустым содержимым', async () => {
    const created = await createDocument();
    expect(created.id).toBeTruthy();
    expect(created.title).toBe('Без названия');
    expect(created.content.type).toBe('doc');
    expect(await listDocuments()).toHaveLength(1);
  });

  it('сохраняет содержимое и обновляет updatedAt', async () => {
    const created = await createDocument({ title: 'Письмо' });
    await new Promise((r) => setTimeout(r, 5));
    const saved = await saveDocument(created.id, { content: doc('Привет, мир') });

    expect(saved.content).toEqual(doc('Привет, мир'));
    expect(saved.updatedAt).toBeGreaterThan(created.updatedAt);

    const read = await getDocument(created.id);
    expect(read?.content).toEqual(doc('Привет, мир'));
    expect(read?.title).toBe('Письмо');
  });

  it('переименовывает с обрезкой пробелов и защитой от пустого имени', async () => {
    const created = await createDocument({ title: 'Старое' });
    expect((await renameDocument(created.id, '  Новое имя  ')).title).toBe('Новое имя');
    expect((await renameDocument(created.id, '   ')).title).toBe('Без названия');
  });

  it('дублирует документ в независимую копию', async () => {
    const created = await createDocument({ title: 'Договор', content: doc('Текст') });
    const copy = await duplicateDocument(created.id);

    expect(copy.id).not.toBe(created.id);
    expect(copy.title).toBe('Договор (копия)');
    expect(copy.content).toEqual(created.content);

    await saveDocument(copy.id, { content: doc('Другой текст') });
    expect((await getDocument(created.id))?.content).toEqual(doc('Текст'));
    expect(await listDocuments()).toHaveLength(2);
  });

  it('удаляет документ', async () => {
    const created = await createDocument();
    await deleteDocument(created.id);
    expect(await getDocument(created.id)).toBeUndefined();
    expect(await listDocuments()).toHaveLength(0);
  });

  it('сортирует список по времени изменения, свежие сверху', async () => {
    const a = await createDocument({ title: 'A' });
    await new Promise((r) => setTimeout(r, 5));
    const b = await createDocument({ title: 'B' });
    await new Promise((r) => setTimeout(r, 5));
    await saveDocument(a.id, { content: doc('обновлён') });

    const list = await listDocuments();
    expect(list.map((d) => d.title)).toEqual(['A', 'B']);
    expect(list[0]?.id).toBe(a.id);
    expect(b.id).toBeTruthy();
  });
});
