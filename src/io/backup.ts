import type { JSONContent } from '@tiptap/core';
import type { DocRecord } from '../store/documents';

export interface BackupDocument {
  title: string;
  content: JSONContent;
  createdAt?: number;
  updatedAt?: number;
}

export interface BackupFile {
  app: 'docflow';
  version: 1;
  exportedAt: string;
  documents: BackupDocument[];
}

const MAX_DOCUMENTS = 500;
const MAX_TITLE = 120;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function buildBackup(documents: DocRecord[], now = Date.now()): BackupFile {
  return {
    app: 'docflow',
    version: 1,
    exportedAt: new Date(now).toISOString(),
    documents: documents.map((doc) => ({
      title: doc.title,
      content: doc.content,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
    })),
  };
}

/** Проверяет файл копии и возвращает документы для восстановления. */
export function parseBackup(raw: string): BackupDocument[] {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new Error('Файл не является JSON');
  }

  if (!isRecord(data) || data.app !== 'docflow') {
    throw new Error('Это не резервная копия DocFlow');
  }
  if (data.version !== 1) {
    throw new Error('Неподдерживаемая версия резервной копии');
  }

  const documents = data.documents;
  if (!Array.isArray(documents) || documents.length === 0) {
    throw new Error('В копии нет документов');
  }
  if (documents.length > MAX_DOCUMENTS) {
    throw new Error('Слишком много документов в копии');
  }

  return documents.map((item, index) => {
    if (
      !isRecord(item) ||
      typeof item.title !== 'string' ||
      !isRecord(item.content) ||
      item.content.type !== 'doc'
    ) {
      throw new Error(`Документ ${index + 1} повреждён`);
    }

    return {
      title: item.title.slice(0, MAX_TITLE).trim() || 'Без названия',
      content: item.content as JSONContent,
    };
  });
}

export function backupFileName(now = new Date()): string {
  const date = now.toISOString().slice(0, 10);
  return `docflow-backup-${date}.json`;
}
