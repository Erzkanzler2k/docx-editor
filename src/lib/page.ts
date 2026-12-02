export type MarginPreset = 'normal' | 'narrow' | 'wide';
export type Orientation = 'portrait' | 'landscape';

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

export function isOrientation(value: string): value is Orientation {
  return value === 'portrait' || value === 'landscape';
}

/** A4 в twips и пикселях для экрана (96 dpi). */
export const PAGE_SIZES: Record<Orientation, { width: number; height: number; pxWidth: number }> = {
  portrait: { width: 11906, height: 16838, pxWidth: 794 },
  landscape: { width: 16838, height: 11906, pxWidth: 1123 },
};

export function pageWidth(orientation: Orientation): number {
  return PAGE_SIZES[orientation].pxWidth;
}

/** Свойства секции OOXML: A4 и поля выбранного пресета. */
export function sectionPage(
  margins: MarginPreset = 'normal',
  orientation: Orientation = 'portrait',
): {
  size: { width: number; height: number; orientation: Orientation };
  margin: { top: number; right: number; bottom: number; left: number };
} {
  const { twips } = PAGE_PRESETS[margins];
  // Библиотека docx сама меняет ширину и высоту местами для landscape,
  // поэтому сюда всегда передаются размеры портретной A4.
  const { width, height } = PAGE_SIZES.portrait;
  return {
    size: { width, height, orientation },
    margin: { top: twips, right: twips, bottom: twips, left: twips },
  };
}

/** CSS-правило @page для печати; вставляется в <style> при смене полей. */
export function printMarginCss(
  margins: MarginPreset,
  orientation: Orientation = 'portrait',
): string {
  const size = orientation === 'landscape' ? 'A4 landscape' : 'A4';
  return `@media print { @page { size: ${size}; margin: ${PAGE_PRESETS[margins].mm}mm; } }`;
}
