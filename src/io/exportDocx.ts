import type { JSONContent } from '@tiptap/core';
import { sectionPage, type MarginPreset, type Orientation } from '../lib/page';
import {
  AlignmentType,
  BorderStyle,
  Document,
  ExternalHyperlink,
  Footer,
  Header,
  HeadingLevel,
  HighlightColor,
  ImageRun,
  LevelFormat,
  LineRuleType,
  Packer,
  PageBreak,
  PageNumber,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  UnderlineType,
  WidthType,
  type IRunOptions,
} from 'docx';

type Block = Paragraph | Table;

const HEADINGS = [
  HeadingLevel.HEADING_1,
  HeadingLevel.HEADING_2,
  HeadingLevel.HEADING_3,
  HeadingLevel.HEADING_4,
] as const;

const ALIGNMENTS: Record<string, (typeof AlignmentType)[keyof typeof AlignmentType]> = {
  left: AlignmentType.LEFT,
  center: AlignmentType.CENTER,
  right: AlignmentType.RIGHT,
  justify: AlignmentType.JUSTIFIED,
};

const NUMBERING_REFERENCE = 'docflow-numbered';

/** Межстрочный интервал из JSON в OOXML (240 twips = одинарный). */
export function lineSpacing(
  value: unknown,
): { line: number; lineRule: (typeof LineRuleType)[keyof typeof LineRuleType] } | undefined {
  const numeric = Number(value);
  if (!value || !Number.isFinite(numeric) || numeric <= 0) return undefined;
  return { line: Math.round(numeric * 240), lineRule: LineRuleType.AUTO };
}

/** Пиксели экрана (96 dpi) в twips для OOXML. */
export function pxToTwips(px: number): number {
  return Math.round(px * 15);
}

/** Первая строка таблицы повторяется на каждой странице Word. */
export function isHeaderRow(row: JSONContent): boolean {
  return (row.content ?? []).some((cell) => cell.type === 'tableHeader');
}

function toHex(color: string | undefined): string | undefined {
  if (!color) return undefined;
  const value = color.trim();
  if (value.startsWith('#')) {
    const hex = value.slice(1);
    if (hex.length === 3) return hex.split('').map((c) => c + c).join('').toUpperCase();
    if (hex.length === 6) return hex.toUpperCase();
    return undefined;
  }
  const rgb = value.match(/^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/i);
  if (rgb) {
    const hex = rgb
      .slice(1, 4)
      .map((part) => Number(part).toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase();
    return hex;
  }
  return undefined;
}

function toHalfPoints(size: string | undefined): number | undefined {
  if (!size) return undefined;
  const match = size.match(/^([\d.]+)\s*(pt|px)?$/i);
  if (!match) return undefined;
  const value = Number(match[1]);
  if (!Number.isFinite(value) || value <= 0) return undefined;
  const pt = (match[2] ?? 'pt').toLowerCase() === 'px' ? value * 0.75 : value;
  return Math.round(pt * 2);
}

type MutableRunOptions = { -readonly [K in keyof IRunOptions]: IRunOptions[K] };

function runOptionsFromMarks(marks: JSONContent['marks'] = []): IRunOptions {
  const options: MutableRunOptions = {};
  for (const mark of marks) {
    switch (mark.type) {
      case 'bold':
        options.bold = true;
        break;
      case 'italic':
        options.italics = true;
        break;
      case 'underline':
        options.underline = { type: UnderlineType.SINGLE };
        break;
      case 'strike':
        options.strike = true;
        break;
      case 'code':
        options.font = 'Consolas';
        break;
      case 'highlight':
        options.highlight = HighlightColor.YELLOW;
        break;
      case 'superscript':
        options.superScript = true;
        break;
      case 'subscript':
        options.subScript = true;
        break;
      case 'textStyle': {
        const color = toHex(mark.attrs?.color ? String(mark.attrs.color) : undefined);
        if (color) options.color = color;
        const size = toHalfPoints(mark.attrs?.fontSize ? String(mark.attrs.fontSize) : undefined);
        if (size) options.size = size;
        if (mark.attrs?.fontFamily) options.font = String(mark.attrs.fontFamily);
        break;
      }
      default:
        break;
    }
  }
  return options;
}

function inlineRuns(nodes: JSONContent[] = []): (TextRun | ExternalHyperlink)[] {
  const children: (TextRun | ExternalHyperlink)[] = [];

  for (const node of nodes) {
    if (node.type === 'hardBreak') {
      children.push(new TextRun({ break: 1 }));
      continue;
    }
    if (node.type !== 'text') continue;

    const options = runOptionsFromMarks(node.marks);
    const link = node.marks?.find((mark) => mark.type === 'link');
    const text = node.text ?? '';

    if (link?.attrs?.href) {
      children.push(
        new ExternalHyperlink({
          link: String(link.attrs.href),
          children: [new TextRun({ ...options, text, style: 'Hyperlink' })],
        }),
      );
    } else {
      children.push(new TextRun({ ...options, text }));
    }
  }

  return children;
}

function paragraphFromNode(node: JSONContent): Paragraph {
  const attrs = node.attrs ?? {};
  const alignment = ALIGNMENTS[String(attrs.textAlign)];
  const indent = Number(attrs.indent ?? 0);

  const spacing = lineSpacing(attrs.lineHeight);

  if (node.type === 'heading') {
    const level = Math.min(4, Math.max(1, Number(attrs.level ?? 1)));
    return new Paragraph({
      heading: HEADINGS[level - 1] ?? HeadingLevel.HEADING_1,
      children: inlineRuns(node.content),
      ...(alignment ? { alignment } : {}),
      ...(indent > 0 ? { indent: { left: indent * 360 } } : {}),
      ...(spacing ? { spacing } : {}),
    });
  }

  return new Paragraph({
    children: inlineRuns(node.content),
    ...(alignment ? { alignment } : {}),
    ...(indent > 0 ? { indent: { left: indent * 360 } } : {}),
    ...(spacing ? { spacing } : {}),
  });
}

function codeBlockToParagraphs(node: JSONContent): Paragraph[] {
  const text = (node.content ?? []).map((child) => child.text ?? '').join('');
  return text.split('\n').map(
    (line, index) =>
      new Paragraph({
        children: [new TextRun({ text: line || ' ', font: 'Consolas', size: 20 })],
        ...(index === 0 ? {} : { indent: { left: 480 } }),
        spacing: { after: 0 },
        shading: { type: ShadingType.CLEAR, fill: 'F4F4F4', color: 'auto' },
      }),
  );
}

function imageToParagraph(node: JSONContent): Paragraph {
  const attrs = node.attrs ?? {};
  const src = String(attrs.src ?? '');
  const alt = String(attrs.alt ?? '');

  const dataUri = src.match(/^data:image\/(png|jpe?g|gif|bmp);base64,/i);
  if (!dataUri) {
    return new Paragraph({
      children: [new TextRun({ text: `[изображение: ${src}]`, italics: true, color: '7C818C' })],
    });
  }

  const kind = (dataUri[1] ?? 'png').toLowerCase();
  const type = kind === 'jpeg' ? 'jpg' : (kind as 'png' | 'jpg' | 'gif' | 'bmp');

  const widthAttr = String(attrs.width ?? '');
  const widthPx = Number(widthAttr.replace(/px$/, '')) || 480;
  const heightPx = Math.round(widthPx * 0.62);

  return new Paragraph({
    alignment: AlignmentType.CENTER,
    children: [
      new ImageRun({
        type,
        data: src,
        transformation: { width: Math.min(widthPx, 640), height: Math.min(heightPx, 900) },
        altText: { name: alt || 'Изображение', description: alt, title: alt },
      }),
    ],
  });
}

function listToBlocks(node: JSONContent, level: number): Block[] {
  const blocks: Block[] = [];
  const ordered = node.type === 'orderedList';
  const isTaskList = node.type === 'taskList';

  for (const item of node.content ?? []) {
    const paragraphs = (item.content ?? []).filter((child) => child.type === 'paragraph');
    const nested = (item.content ?? []).filter(
      (child) => child.type !== 'paragraph' && child.type !== 'text',
    );

    paragraphs.forEach((paragraph, index) => {
      const prefix =
        isTaskList && index === 0
          ? item.attrs?.checked === true
            ? '☑ '
            : '☐ '
          : '';
      const runs = inlineRuns(paragraph.content);
      blocks.push(
        new Paragraph({
          children: prefix ? [new TextRun({ text: prefix }), ...runs] : runs,
          ...(ordered
            ? { numbering: { reference: NUMBERING_REFERENCE, level: Math.min(level, 8) } }
            : { bullet: { level: Math.min(level, 8) } }),
          spacing: { after: 60 },
        }),
      );
    });

    for (const child of nested) {
      blocks.push(...nodeToBlocks(child, level + 1));
    }
  }

  return blocks;
}

function tableToTable(node: JSONContent): Table {
  const rows = (node.content ?? []).map((row) => {
    const cells = (row.content ?? []).map((cell) => {
      const isHeader = cell.type === 'tableHeader';
      const colwidth = Array.isArray(cell.attrs?.colwidth)
        ? Number((cell.attrs.colwidth as unknown[])[0])
        : 0;
      const width =
        Number.isFinite(colwidth) && colwidth > 0
          ? { size: pxToTwips(colwidth), type: WidthType.DXA }
          : undefined;

      return new TableCell({
        children: nodesToBlocks(cell.content),
        ...(isHeader
          ? { shading: { type: ShadingType.CLEAR, fill: 'F2F0EA', color: 'auto' } }
          : {}),
        ...(width ? { width } : {}),
      });
    });
    return new TableRow({
      children: cells,
      ...(isHeaderRow(row) ? { tableHeader: true } : {}),
    });
  });

  return new Table({
    rows,
    width: { size: 100, type: WidthType.PERCENTAGE },
  });
}

function nodeToBlocks(node: JSONContent, listLevel = 0): Block[] {
  switch (node.type) {
    case 'paragraph':
    case 'heading':
      return [paragraphFromNode(node)];
    case 'blockquote':
      return nodesToBlocks(node.content).map((block) =>
        block instanceof Paragraph
          ? new Paragraph({
              children: block.options.children ?? [],
              indent: { left: 480 },
              border: {
                left: { style: BorderStyle.SINGLE, size: 12, color: 'B9C6F5', space: 8 },
              },
            })
          : block,
      );
    case 'codeBlock':
      return codeBlockToParagraphs(node);
    case 'horizontalRule':
      return [
        new Paragraph({
          text: '',
          border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: 'C5BFB2' } },
        }),
      ];
    case 'pageBreak':
      return [new Paragraph({ children: [new PageBreak()] })];
    case 'image':
      return [imageToParagraph(node)];
    case 'bulletList':
    case 'orderedList':
    case 'taskList':
      return listToBlocks(node, listLevel);
    case 'table':
      return [tableToTable(node)];
    default:
      return node.content ? nodesToBlocks(node.content, listLevel) : [];
  }
}

function nodesToBlocks(nodes: JSONContent[] = [], listLevel = 0): Block[] {
  return nodes.flatMap((node) => nodeToBlocks(node, listLevel));
}

/** Собирает настоящий OOXML-документ из JSON редактора. */
export async function exportDocx(
  content: JSONContent,
  title: string,
  options: {
    margins?: MarginPreset;
    orientation?: Orientation;
    defaultFont?: string;
    defaultSizePt?: number;
    headerText?: string;
    footerText?: string;
    pageNumbers?: boolean;
  } = {},
): Promise<Blob> {
  const blocks = nodesToBlocks(content.content);
  const children: Block[] = blocks.length > 0 ? blocks : [new Paragraph({ children: [] })];

  const headerText = options.headerText?.trim() ?? '';
  const footerText = options.footerText?.trim() ?? '';
  const pageNumbers = options.pageNumbers === true;

  const headerBlock = headerText
    ? new Header({
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new TextRun({ text: headerText, size: 18, color: '666B75' })],
          }),
        ],
      })
    : undefined;

  const footerParts: Array<string | (typeof PageNumber)[keyof typeof PageNumber]> = [];
  if (footerText) footerParts.push(footerText);
  if (pageNumbers) {
    if (footerText) footerParts.push('   ·   ');
    footerParts.push('Стр. ', PageNumber.CURRENT, ' из ', PageNumber.TOTAL_PAGES);
  }

  const footerBlock =
    footerParts.length > 0
      ? new Footer({
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [new TextRun({ children: footerParts, size: 18, color: '666B75' })],
            }),
          ],
        })
      : undefined;

  const document = new Document({
    title: title.trim() || 'Документ',
    creator: 'DocFlow',
    description: 'Создано в DocFlow — бесплатном онлайн-редакторе документов',
    styles: {
      default: {
        document: {
          run: {
            font: options.defaultFont ?? 'Calibri',
            size: Math.round((options.defaultSizePt ?? 11) * 2),
          },
          paragraph: { spacing: { after: 120 } },
        },
      },
    },
    numbering: {
      config: [
        {
          reference: NUMBERING_REFERENCE,
          levels: Array.from({ length: 9 }, (_, level) => ({
            level,
            format: LevelFormat.DECIMAL,
            text: `%${level + 1}.`,
            alignment: AlignmentType.START,
            style: {
              paragraph: { indent: { left: 720 * (level + 1), hanging: 360 } },
            },
          })),
        },
      ],
    },
    sections: [
      {
        properties: { page: sectionPage(options.margins, options.orientation) },
        ...(headerBlock ? { headers: { default: headerBlock } } : {}),
        ...(footerBlock ? { footers: { default: footerBlock } } : {}),
        children,
      },
    ],
  });

  return Packer.toBlob(document);
}
