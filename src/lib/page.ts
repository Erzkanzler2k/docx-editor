export type MarginPreset = 'normal' | 'narrow' | 'wide';

export interface PagePreset {
  /** Поля в миллиметрах — для печати. */
  mm: number;
  /** Поля в twips (1/1440 дюйма) — для OOXML. */
  twips: number;
  /** CSS-отступы листа на экране. */
  padding: string;
}

export const PAGE_PRESETS: Record<MarginPreset, PagePreset> = {
  normal: { mm: 20, twips: 1134, padding: '80px 88px' },
  narrow: { mm: 12, twips: 680, padding: '52px 52px' },
  wide: { mm: 30, twips: 1701, padding: '96px 132px' },
};

export function isMarginPreset(value: string): value is MarginPreset {
  return value === 'normal' || value === 'narrow' || value === 'wide';
}

/** Свойства секции OOXML: A4 и поля выбранного пресета. */
export function sectionPage(margins: MarginPreset = 'normal') {
  const { twips } = PAGE_PRESETS[margins];
  return {
    size: { width: 11906, height: 16838 },
    margin: { top: twips, right: twips, bottom: twips, left: twips },
  };
}

/** CSS-правило @page для печати; вставляется в <style> при смене полей. */
export function printMarginCss(margins: MarginPreset): string {
  return `@media print { @page { size: A4; margin: ${PAGE_PRESETS[margins].mm}mm; } }`;
}
