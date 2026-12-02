import { describe, expect, it } from 'vitest';
import type { JSONContent } from '@tiptap/core';
import { TEMPLATES, getTemplate, templateContent } from './index';

function collectText(node: JSONContent): string {
  const own = node.text ?? '';
  const children = (node.content ?? []).map(collectText).join(' ');
  return `${own} ${children}`.trim();
}

function collectTypes(node: JSONContent, types: string[] = []): string[] {
  types.push(node.type ?? '');
  for (const child of node.content ?? []) collectTypes(child, types);
  return types;
}

const ALLOWED_NODES = new Set([
  'doc',
  'paragraph',
  'heading',
  'text',
  'bulletList',
  'orderedList',
  'listItem',
  'table',
  'tableRow',
  'tableHeader',
  'tableCell',
  'hardBreak',
]);

describe('шаблоны документов', () => {
  it('содержит три шаблона с уникальными id', () => {
    expect(TEMPLATES).toHaveLength(3);
    expect(new Set(TEMPLATES.map((t) => t.id)).size).toBe(3);
  });

  it('каждый шаблон — валидный документ с осмысленным текстом', () => {
    for (const template of TEMPLATES) {
      expect(template.title.length).toBeGreaterThan(2);
      expect(template.description.length).toBeGreaterThan(10);
      expect(template.content.type).toBe('doc');
      expect(collectText(template.content).length).toBeGreaterThan(100);
    }
  });

  it('использует только поддерживаемые схемой узлы', () => {
    for (const template of TEMPLATES) {
      for (const type of collectTypes(template.content)) {
        expect(ALLOWED_NODES.has(type), `${template.id}: ${type}`).toBe(true);
      }
    }
  });

  it('находит шаблон по id', () => {
    expect(getTemplate('resume')?.title).toBe('Резюме');
    expect(getTemplate('contract')?.content.type).toBe('doc');
  });

  it('копирует содержимое, не деля ссылки с шаблоном', () => {
    const template = getTemplate('resume');
    expect(template).toBeDefined();
    if (!template) return;

    const copy = templateContent(template);
    expect(copy).toEqual(template.content);
    expect(copy).not.toBe(template.content);
    expect(copy.content?.[0]).not.toBe(template.content.content?.[0]);
  });
});
