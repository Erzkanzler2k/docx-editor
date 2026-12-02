import { describe, expect, it } from 'vitest';
import {
  PAGE_PRESETS,
  isMarginPreset,
  isOrientation,
  pageWidth,
  printMarginCss,
  sectionPage,
} from './page';

describe('поля страницы', () => {
  it('хранит миллиметры и twips для трёх пресетов', () => {
    expect(PAGE_PRESETS.normal.mm).toBe(20);
    expect(PAGE_PRESETS.narrow.mm).toBe(12);
    expect(PAGE_PRESETS.wide.mm).toBe(30);

    expect(PAGE_PRESETS.normal.twips).toBe(1134);
    expect(PAGE_PRESETS.narrow.twips).toBe(680);
    expect(PAGE_PRESETS.wide.twips).toBe(1701);
  });

  it('собирает свойства страницы A4 с одинаковыми полями', () => {
    expect(sectionPage('normal')).toEqual({
      size: { width: 11906, height: 16838, orientation: 'portrait' },
      margin: { top: 1134, right: 1134, bottom: 1134, left: 1134 },
    });

    expect(sectionPage('wide').margin).toEqual({
      top: 1701,
      right: 1701,
      bottom: 1701,
      left: 1701,
    });
  });

  it('по умолчанию использует обычные поля', () => {
    expect(sectionPage().margin.left).toBe(PAGE_PRESETS.normal.twips);
  });

  it('отдаёт @page с миллиметрами для печати', () => {
    expect(printMarginCss('narrow')).toBe(
      '@media print { @page { size: A4; margin: 12mm; } }',
    );
    expect(printMarginCss('wide')).toContain('margin: 30mm');
  });

  it('распознаёт только известные пресеты', () => {
    expect(isMarginPreset('wide')).toBe(true);
    expect(isMarginPreset('huge')).toBe(false);
  });
});

describe('ориентация страницы', () => {
  it('помечает альбомную ориентацию, размеры остаются портретными', () => {
    // docx меняет ширину и высоту местами по флагу orientation.
    expect(sectionPage('normal', 'landscape')).toEqual({
      size: { width: 11906, height: 16838, orientation: 'landscape' },
      margin: { top: 1134, right: 1134, bottom: 1134, left: 1134 },
    });
    expect(sectionPage('normal', 'portrait').size.orientation).toBe('portrait');
  });

  it('печатает альбомную ориентацию', () => {
    expect(printMarginCss('normal', 'landscape')).toContain('size: A4 landscape');
    expect(printMarginCss('normal', 'portrait')).toContain('size: A4;');
  });

  it('отдаёт ширину листа в пикселях', () => {
    expect(pageWidth('portrait')).toBe(794);
    expect(pageWidth('landscape')).toBe(1123);
  });

  it('распознаёт ориентацию', () => {
    expect(isOrientation('landscape')).toBe(true);
    expect(isOrientation('diagonal')).toBe(false);
  });
});
