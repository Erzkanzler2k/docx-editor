export interface HeaderSettings {
  header: string;
  footer: string;
  pageNumbers: boolean;
}

export const DEFAULT_HEADER_SETTINGS: HeaderSettings = {
  header: '',
  footer: '',
  pageNumbers: false,
};

export function normalizeHeaderSettings(raw: unknown): HeaderSettings {
  if (!raw || typeof raw !== 'object') return DEFAULT_HEADER_SETTINGS;

  const data = raw as Partial<HeaderSettings>;
  return {
    header: typeof data.header === 'string' ? data.header.slice(0, 200) : '',
    footer: typeof data.footer === 'string' ? data.footer.slice(0, 200) : '',
    pageNumbers: data.pageNumbers === true,
  };
}

export function headerStorageKey(documentId: string): string {
  return `docflow:header:${documentId}`;
}

export function loadHeaderSettings(
  documentId: string,
  storage: Pick<Storage, 'getItem'> = localStorage,
): HeaderSettings {
  try {
    const raw = storage.getItem(headerStorageKey(documentId));
    return raw ? normalizeHeaderSettings(JSON.parse(raw)) : DEFAULT_HEADER_SETTINGS;
  } catch {
    return DEFAULT_HEADER_SETTINGS;
  }
}

export function saveHeaderSettings(
  documentId: string,
  settings: HeaderSettings,
  storage: Pick<Storage, 'setItem'> = localStorage,
): void {
  try {
    storage.setItem(headerStorageKey(documentId), JSON.stringify(settings));
  } catch {
    // Квота или приватный режим — колонтитулы просто не запомнятся.
  }
}
