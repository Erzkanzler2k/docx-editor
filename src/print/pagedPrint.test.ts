import { describe, expect, it } from 'vitest';
import { buildPrintCss, preparePrintHtml, type PagedPrintOptions } from './pagedPrint';

const base: PagedPrintOptions = {
  html: '',
  margins: 'normal',
  orientation: 'portrait',
  defaults: { fontFamily: 'Georgia', fontSizePt: 12 },
  header: 'Отчёт за квартал',
  footer: 'ООО «Ромашка»',
  pageNumbers: true,
};

describe('печать через Paged.js', () => {
  it('собирает @page с полями, колонтитулами и номерами', () => {
    const css = buildPrintCss(base);

    expect(css).toContain('@page');
    expect(css).toContain('size: A4;');
    expect(css).toContain('margin: 20mm;');
    expect(css).toContain('content: "Отчёт за квартал"');
    expect(css).toContain('"ООО «Ромашка» · "');
    expect(css).toContain('counter(page)');
    expect(css).toContain('counter(pages)');
    expect(css).toContain('font-family: "Georgia"');
    expect(css).toContain('font-size: 12pt');
  });

  it('учитывает альбомную ориентацию и широкие поля', () => {
    const css = buildPrintCss({ ...base, margins: 'wide', orientation: 'landscape' });
    expect(css).toContain('size: A4 landscape;');
    expect(css).toContain('margin: 30mm;');
  });

  it('не выводит счётчики, если номера выключены', () => {
    const css = buildPrintCss({ ...base, pageNumbers: false, header: '', footer: 'Черновик' });
    expect(css).not.toContain('counter(page)');
    expect(css).toContain('content: "Черновик"');
    expect(css).toContain('@top-center');
  });

  it('экранирует кавычки и переводы строк в колонтитулах', () => {
    const css = buildPrintCss({
      ...base,
      header: 'Отчёт "Q1"\nвторая строка',
      footer: '',
    });
    expect(css).toContain('content: "Отчёт Q1 вторая строка"');
  });

  it('выносит строку с th в thead для повтора на страницах', () => {
    const html =
      '<table><tbody><tr><th>Регион</th><th>Факт</th></tr><tr><td>Москва</td><td>100</td></tr></tbody></table>';
    const prepared = preparePrintHtml(html);

    expect(prepared).toContain('<thead>');
    expect(prepared).toContain('<th>Регион</th>');
    expect(prepared.indexOf('<thead>')).toBeLessThan(prepared.indexOf('<tbody>'));
  });

  it('не трогает таблицы без шапки и не дублирует thead', () => {
    const withoutHeader = '<table><tbody><tr><td>1</td><td>2</td></tr></tbody></table>';
    expect(preparePrintHtml(withoutHeader)).not.toContain('<thead>');

    const withThead =
      '<table><thead><tr><th>A</th></tr></thead><tbody><tr><td>1</td></tr></tbody></table>';
    const prepared = preparePrintHtml(withThead);
    expect(prepared.match(/<thead>/g)).toHaveLength(1);
  });
});
