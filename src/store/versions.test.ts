import { beforeEach, describe, expect, it } from 'vitest';
import { __resetDbForTests } from './db';
import { clearVersions, listVersions, saveVersion } from './versions';

const doc = (text: string) => ({
  type: 'doc',
  content: [{ type: 'paragraph', content: [{ type: 'text', text }] }],
});

describe('история версий', () => {
  beforeEach(async () => {
    await __resetDbForTests();
  });

  it('сохраняет версии и отдаёт свежие первыми', async () => {
    await saveVersion('doc-1', 'Документ', doc('первая'));
    await new Promise((r) => setTimeout(r, 5));
    await saveVersion('doc-1', 'Документ', doc('вторая'));

    const versions = await listVersions('doc-1');
    expect(versions).toHaveLength(2);
    expect(versions[0]?.content).toEqual(doc('вторая'));
  });

  it('держит не больше лимита версий', async () => {
    for (let i = 0; i < 7; i += 1) {
      await saveVersion('doc-2', 'Документ', doc(`версия ${i}`), 3);
    }
    const versions = await listVersions('doc-2');
    expect(versions).toHaveLength(3);
    expect(versions[0]?.content).toEqual(doc('версия 6'));
  });

  it('не смешивает версии разных документов', async () => {
    await saveVersion('a', 'A', doc('a'));
    await saveVersion('b', 'B', doc('b'));
    expect(await listVersions('a')).toHaveLength(1);
    expect(await listVersions('b')).toHaveLength(1);
  });

  it('удаляет историю документа', async () => {
    await saveVersion('doc-3', 'Документ', doc('x'));
    await clearVersions('doc-3');
    expect(await listVersions('doc-3')).toHaveLength(0);
  });
});
