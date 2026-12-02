import type { JSONContent } from '@tiptap/core';
import { dbDelete, dbGet, dbGetAll, dbPut, __resetDbForTests } from './db';

export interface DocRecord {
  id: string;
  title: string;
  content: JSONContent;
  createdAt: number;
  updatedAt: number;
}

export const UNTITLED = 'Без названия';
export const DEFAULT_TITLE = UNTITLED;

export function emptyDocument(): JSONContent {
  return { type: 'doc', content: [{ type: 'paragraph' }] };
}

function makeId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `doc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

function normalizeTitle(raw: string | undefined | null): string {
  const value = (raw ?? '').trim().replace(/\s+/g, ' ');
  return value.length > 0 ? value : UNTITLED;
}

export async function listDocuments(): Promise<DocRecord[]> {
  const all = await dbGetAll<DocRecord>();
  return all.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function getDocument(id: string): Promise<DocRecord | undefined> {
  return dbGet<DocRecord>(id);
}

export async function createDocument(
  init: Partial<Pick<DocRecord, 'title' | 'content'>> = {},
): Promise<DocRecord> {
  const now = Date.now();
  const record: DocRecord = {
    id: makeId(),
    title: normalizeTitle(init.title ?? UNTITLED),
    content: init.content ?? emptyDocument(),
    createdAt: now,
    updatedAt: now,
  };
  await dbPut(record);
  return record;
}

export async function saveDocument(
  id: string,
  patch: Partial<Pick<DocRecord, 'title' | 'content'>>,
): Promise<DocRecord> {
  const existing = await getDocument(id);
  if (!existing) throw new Error('Документ не найден');

  const next: DocRecord = {
    ...existing,
    ...patch,
    title: patch.title !== undefined ? normalizeTitle(patch.title) : existing.title,
    updatedAt: Date.now(),
  };
  await dbPut(next);
  return next;
}

export async function renameDocument(id: string, title: string): Promise<DocRecord> {
  return saveDocument(id, { title });
}

export async function duplicateDocument(id: string): Promise<DocRecord> {
  const source = await getDocument(id);
  if (!source) throw new Error('Документ не найден');

  const suffix = ' (копия)';
  const base = source.title.endsWith(suffix) ? source.title.slice(0, -suffix.length) : source.title;
  return createDocument({
    title: `${base}${suffix}`,
    content: structuredCloneSafe(source.content),
  });
}

export async function deleteDocument(id: string): Promise<void> {
  await dbDelete(id);
}

/** structuredClone есть не везде в старых Safari — аккуратный фолбэк. */
function structuredCloneSafe<T>(value: T): T {
  if (typeof structuredClone === 'function') return structuredClone(value);
  return JSON.parse(JSON.stringify(value)) as T;
}

export { __resetDbForTests };
