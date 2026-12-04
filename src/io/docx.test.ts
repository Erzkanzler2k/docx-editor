import { describe, expect, it } from 'vitest';
import {
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
} from 'docx';
import mammoth from 'mammoth';
import { strFromU8, unzipSync } from 'fflate';
import type { JSONContent } from '@tiptap/core';
import { exportDocx, isHeaderRow, lineSpacing, pxToTwips } from './exportDocx';
import { docxFileName } from '../lib/utils';
import { importDocx, sanitizeImportedHtml, htmlToPlainText } from './importDocx';
import { exportHtml } from './exportHtml';
import { jsonToHtml } from './jsonToHtml';

const PNG_1PX =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

async function buildSampleDocx(): Promise<ArrayBuffer> {
  const doc = new Document({
    sections: [
      {
        children: [
        new Paragraph({
          heading: HeadingLevel.HEADING_1,
          children: [new TextRun('Заголовок договора')],
        }),
        new Paragraph({ children: [new TextRun('Первый абзац текста.')] }),
        new Table({
          rows: [
            new TableRow({
              children: [
                new TableCell({ children: [new Paragraph('A1')] }),
                new TableCell({ children: [new Paragraph('B1')] }),
              ],
            }),
            new TableRow({
              children: [
                new TableCell({ children: [new Paragraph('A2')] }),
                new TableCell({ children: [new Paragraph('B2')] }),
              ],
            }),
          ],
        }),
        ],
      },
    ],
  });
  const buffer = await Packer.toBuffer(doc);
  return buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength) as ArrayBuffer;
}

const sampleContent: JSONContent = {
  type: 'doc',
  content: [
    {
      type: 'heading',
      attrs: { level: 1 },
      content: [{ type: 'text', text: 'Заголовок' }],
    },
    {
      type: 'paragraph',
      content: [
        { type: 'text', text: 'Обычный ' },
        { type: 'text', text: 'жирный', marks: [{ type: 'bold' }] },
        { type: 'text', text: ' и курсив', marks: [{ type: 'italic' }] },
      ],
    },
    {
      type: 'paragraph',
      content: [
        {
          type: 'text',
          text: 'ссылка',
          marks: [{ type: 'link', attrs: { href: 'https://example.com' } }],
        },
      ],
    },
    {
      type: 'table',
      content: [
        {
          type: 'tableRow',
          content: [
            {
              type: 'tableHeader',
              content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Колонка A' }] }],
            },
            {
              type: 'tableHeader',
              content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Колонка B' }] }],
            },
          ],
        },
        {
          type: 'tableRow',
          content: [
            {
              type: 'tableCell',
              content: [{ type: 'paragraph', content: [{ type: 'text', text: '1' }] }],
            },
            {
              type: 'tableCell',
              content: [{ type: 'paragraph', content: [{ type: 'text', text: '2' }] }],
            },
          ],
        },
      ],
    },
    { type: 'image', attrs: { src: PNG_1PX, alt: 'точка' } },
  ],
};

describe('импорт .docx', () => {
  it('восстанавливает заголовок, абзацы и таблицу', async () => {
    const buffer = await buildSampleDocx();
    const { html, warnings } = await importDocx(buffer);

    expect(warnings).toEqual([]);
    expect(html).toContain('Заголовок договора');
    expect(html).toMatch(/<h1[^>]*>Заголовок договора<\/h1>/);
    expect(html).toContain('Первый абзац текста.');
    expect(html).toMatch(/<table[\s>]/);
  });

  it('вычищает скрипты и обработчики из импортированного HTML', () => {
    const dirty =
      '<p onclick="steal()">текст</p><script>alert(1)</script>' +
      '<img src="data:image/png;base64,AAA" onerror="alert(2)">';
    const clean = sanitizeImportedHtml(dirty);

    expect(clean).toContain('текст');
    expect(clean).not.toContain('script');
    expect(clean).not.toContain('onerror');
    expect(clean).not.toContain('onclick');
    expect(clean).toContain('data:image/png;base64,AAA');
  });

  it('сохраняет базовое форматирование (жирный, списки)', async () => {
    const doc = new Document({
      sections: [
        {
          children: [
            new Paragraph({
              children: [new TextRun({ text: 'важно', bold: true })],
            }),
          ],
        },
      ],
    });
    const buffer = await Packer.toBuffer(doc);
    const arrayBuffer = buffer.buffer.slice(
      buffer.byteOffset,
      buffer.byteOffset + buffer.byteLength,
    ) as ArrayBuffer;

    const { html } = await importDocx(arrayBuffer);
    expect(html.toLowerCase()).toMatch(/<(strong|b)/);
    expect(htmlToPlainText(html)).toContain('важно');
  });
});

describe('экспорт .docx', () => {
  it('содержит заголовок, жирный текст, таблицу и изображение', async () => {
    const blob = await exportDocx(sampleContent, 'Тестовый документ');
    expect(blob.size).toBeGreaterThan(1000);

    const arrayBuffer = await blob.arrayBuffer();
    const { value } = await mammoth.convertToHtml({ buffer: Buffer.from(arrayBuffer) });

    expect(value).toMatch(/<h1[^>]*>Заголовок<\/h1>/);
    expect(value).toContain('<strong>жирный</strong>');
    expect(value).toContain('<em>');
    expect(value).toContain('https://example.com');
    expect(value).toMatch(/<table[\s>]/);
    expect(value).toContain('Колонка A');
    // mammoth по умолчанию выносит картинки в отдельные файлы; проверяем,
    // что изображение вообще попало в документ.
    const { value: withImages } = await mammoth.convertToHtml(
      { buffer: Buffer.from(arrayBuffer) },
      { convertImage: mammoth.images.imgElement(async () => ({ src: 'img-1.png' })) },
    );
    expect(withImages).toContain('<img');
  });

  it('переживает документ без содержимого', async () => {
    const blob = await exportDocx({ type: 'doc', content: [] }, 'Пустой');
    expect(blob.size).toBeGreaterThan(100);
  });

  it('пишет колонтитулы и номера страниц', async () => {
    const blob = await exportDocx(sampleContent, 'Договор', {
      headerText: 'Отчёт за квартал',
      footerText: 'ООО «Ромашка»',
      pageNumbers: true,
    });
    const zip = unzipSync(new Uint8Array(await blob.arrayBuffer()));
    const headerFile = zip['word/header1.xml'];
    const footerFile = zip['word/footer1.xml'];

    expect(headerFile).toBeDefined();
    expect(footerFile).toBeDefined();
    expect(strFromU8(headerFile!)).toContain('Отчёт за квартал');
    const footer = strFromU8(footerFile!);
    expect(footer).toContain('ООО «Ромашка»');
    expect(footer).toMatch(/PAGE/);
  });

  it('не создаёт колонтитулы без текста', async () => {
    const blob = await exportDocx({ type: 'doc', content: [] }, 'Пустой');
    const zip = unzipSync(new Uint8Array(await blob.arrayBuffer()));
    expect(zip['word/header1.xml']).toBeUndefined();
    expect(zip['word/footer1.xml']).toBeUndefined();
  });

  it('маппит межстрочный интервал в OOXML', () => {
    expect(lineSpacing('1.5')).toEqual({ line: 360, lineRule: 'auto' });
    expect(lineSpacing('2')).toEqual({ line: 480, lineRule: 'auto' });
    expect(lineSpacing('')).toBeUndefined();
    expect(lineSpacing(null)).toBeUndefined();
    expect(lineSpacing('abc')).toBeUndefined();
  });

  it('переводит ширину колонки в twips', () => {
    expect(pxToTwips(100)).toBe(1500);
    expect(pxToTwips(128)).toBe(1920);
    expect(pxToTwips(0)).toBe(0);
  });

  it('распознаёт строку-шапку таблицы', () => {
    expect(
      isHeaderRow({ type: 'tableRow', content: [{ type: 'tableHeader' }, { type: 'tableCell' }] }),
    ).toBe(true);
    expect(
      isHeaderRow({ type: 'tableRow', content: [{ type: 'tableCell' }, { type: 'tableCell' }] }),
    ).toBe(false);
  });

  it('формирует безопасное имя файла', () => {
    expect(docxFileName('Мой документ: тест?')).toBe('Мой документ тест.docx');
    expect(docxFileName('   ')).toBe('Документ.docx');
    expect(docxFileName('Отчёт.docx')).toBe('Отчёт.docx');
  });
});

describe('экспорт HTML', () => {
  it('отдаёт самостоятельный документ с заголовком и текстом', () => {
    const html = exportHtml(jsonToHtml(sampleContent), 'Мой файл');
    expect(html).toContain('<!doctype html>');
    expect(html).toContain('<title>Мой файл</title>');
    expect(html).toContain('Заголовок');
    expect(html).toContain('<table');
  });
});
