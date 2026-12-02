/** Считает слова так же, как статус-бар: пробелы, переводы строк и тире-разделители. */
export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

import type { JSONContent } from '@tiptap/core';

/** Весь текст документа без разметки — для поиска по содержимому. */
export function documentText(content: JSONContent): string {
  const parts: string[] = [];

  const walk = (node: JSONContent) => {
    if (typeof node.text === 'string') parts.push(node.text);
    for (const child of node.content ?? []) walk(child);
  };

  walk(content);
  return parts.join(' ').replace(/\s+/g, ' ').trim();
}

/** Короткий фрагмент вокруг первого совпадения. */
export function excerptAround(text: string, query: string, radius = 40): string {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (!query) return normalized.slice(0, radius * 2);

  const index = normalized.toLowerCase().indexOf(query.toLowerCase());
  if (index < 0) return normalized.slice(0, radius * 2);

  const start = Math.max(0, index - radius);
  const end = Math.min(normalized.length, index + query.length + radius);
  const prefix = start > 0 ? '…' : '';
  const suffix = end < normalized.length ? '…' : '';
  return `${prefix}${normalized.slice(start, end).trim()}${suffix}`;
}
