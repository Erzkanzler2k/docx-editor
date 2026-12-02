import type { JSONContent } from '@tiptap/core';
import { dbDelete, dbGetAll, dbPut } from './db';

export const VERSIONS_KEEP = 10;

export interface VersionRecord {
  id: string;
  documentId: string;
  title: string;
  content: JSONContent;
  createdAt: number;
}

let lastTimestamp = 0;

/** Монотонное время: две версии в одну миллисекунду не теряют порядок. */
function nextTimestamp(): number {
  lastTimestamp = Math.max(Date.now(), lastTimestamp + 1);
  return lastTimestamp;
}

function makeId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `ver_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export async function listVersions(documentId: string): Promise<VersionRecord[]> {
  const all = await dbGetAll<VersionRecord>('versions');
  return all
    .filter((version) => version.documentId === documentId)
    .sort((a, b) => b.createdAt - a.createdAt);
}

export async function pruneVersions(documentId: string, keep = VERSIONS_KEEP): Promise<void> {
  const versions = await listVersions(documentId);
  for (const old of versions.slice(keep)) {
    await dbDelete(old.id, 'versions');
  }
}

export async function saveVersion(
  documentId: string,
  title: string,
  content: JSONContent,
  keep = VERSIONS_KEEP,
): Promise<VersionRecord> {
  const record: VersionRecord = {
    id: makeId(),
    documentId,
    title,
    content,
    createdAt: nextTimestamp(),
  };
  await dbPut(record, 'versions');
  await pruneVersions(documentId, keep);
  return record;
}

export async function clearVersions(documentId: string): Promise<void> {
  const versions = await listVersions(documentId);
  for (const version of versions) {
    await dbDelete(version.id, 'versions');
  }
}
