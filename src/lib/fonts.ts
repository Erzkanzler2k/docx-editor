export const FONTS = [
  'Calibri',
  'Aptos',
  'Arial',
  'Georgia',
  'Times New Roman',
  'Verdana',
  'Trebuchet MS',
  'Courier New',
];

export const PT_SIZES = [8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 32, 36, 48, 72];

export interface DocDefaults {
  fontFamily: string;
  fontSizePt: number;
}

export const DEFAULT_DOC_DEFAULTS: DocDefaults = { fontFamily: 'Calibri', fontSizePt: 11 };

export function ptToPx(pt: number): number {
  return Math.round((pt * 4) / 3 * 100) / 100;
}

/** Читает настройки из localStorage, отбрасывая испорченные значения. */
export function parseDocDefaults(raw: string | null): DocDefaults {
  if (!raw) return DEFAULT_DOC_DEFAULTS;

  try {
    const data = JSON.parse(raw) as Partial<DocDefaults>;
    const fontFamily =
      typeof data.fontFamily === 'string' && data.fontFamily.trim()
        ? data.fontFamily.trim().slice(0, 60)
        : DEFAULT_DOC_DEFAULTS.fontFamily;
    const size = Number(data.fontSizePt);
    const fontSizePt =
      Number.isFinite(size) && size >= 6 && size <= 96 ? size : DEFAULT_DOC_DEFAULTS.fontSizePt;

    return { fontFamily, fontSizePt };
  } catch {
    return DEFAULT_DOC_DEFAULTS;
  }
}
