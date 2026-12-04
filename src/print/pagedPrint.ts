import { PAGE_PRESETS, type MarginPreset, type Orientation } from '../lib/page';
import type { DocDefaults } from '../lib/fonts';

export interface PagedPrintOptions {
  html: string;
  margins: MarginPreset;
  orientation: Orientation;
  defaults: DocDefaults;
  header: string;
  footer: string;
  pageNumbers: boolean;
}

/** Кавычки и переводы строк ломают content в @page. */
function cssString(value: string): string {
  return value.replace(/["\\\r\n]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 200);
}

export function buildPrintCss(options: PagedPrintOptions): string {
  const mm = PAGE_PRESETS[options.margins].mm;
  const size = options.orientation === 'landscape' ? 'A4 landscape' : 'A4';
  const header = cssString(options.header);
  const footer = cssString(options.footer);
  const pageCounter = options.pageNumbers
    ? '"Стр. " counter(page) " из " counter(pages)'
    : '';
  const footerContent = options.pageNumbers
    ? [footer ? `"${footer} · "` : '', pageCounter].filter(Boolean).join(' ')
    : footer
      ? `"${footer}"`
      : '';

  return `
@page {
  size: ${size};
  margin: ${mm}mm;
  @top-center {
    content: ${header ? `"${header}"` : 'none'};
    font-family: "Calibri", "Carlito", Arial, sans-serif;
    font-size: 9pt;
    color: #5e554a;
  }
  @bottom-center {
    content: ${footerContent || 'none'};
    font-family: "Calibri", "Carlito", Arial, sans-serif;
    font-size: 9pt;
    color: #5e554a;
  }
}

html, body { margin: 0; padding: 0; }

body {
  font-family: "${options.defaults.fontFamily}", "Calibri", Arial, sans-serif;
  font-size: ${options.defaults.fontSizePt}pt;
  line-height: 1.5;
  color: #16181c;
}

p { margin: 0 0 0.55em; }
h1, h2, h3, h4 { font-weight: 700; line-height: 1.25; margin: 0.85em 0 0.4em; break-after: avoid; }
h1 { font-size: 2em; }
h2 { font-size: 1.55em; }
h3 { font-size: 1.25em; }
h4 { font-size: 1.05em; }
ul, ol { padding-left: 1.6em; margin: 0 0 0.6em; }
li { margin: 0.15em 0; }
blockquote { margin: 0.7em 0; padding-left: 1em; border-left: 3px solid #b9c6f5; color: #4b4f58; }
pre { padding: 0.8em; background: #f2f0ea; border-radius: 6px; overflow-wrap: anywhere; }
code { font-family: "Consolas", monospace; font-size: 0.9em; }
a { color: inherit; text-decoration: underline; }

table { width: 100%; border-collapse: collapse; margin: 0.8em 0; }
th, td { border: 1px solid #c5bfb2; padding: 6px 8px; vertical-align: top; text-align: left; }
th { background: #f2f0ea; }
thead { display: table-header-group; }
tr { break-inside: avoid; }

img { max-width: 100%; height: auto; }

.page-break {
  break-after: page;
  height: 0;
  margin: 0;
  border: 0;
  font-size: 0;
}

[data-page-break] { break-after: page; height: 0; margin: 0; border: 0; font-size: 0; }
`;
}

/** Первую строку с th выносим в thead: Paged.js повторяет её на каждой странице. */
export function preparePrintHtml(html: string): string {
  const parsed = new DOMParser().parseFromString(`<div id="print-source">${html}</div>`, 'text/html');
  const root = parsed.getElementById('print-source');
  if (!root) return html;

  for (const table of Array.from(root.querySelectorAll('table'))) {
    if (table.querySelector('thead')) continue;
    const firstRow = table.querySelector('tr');
    if (!firstRow || !firstRow.querySelector('th')) continue;

    const thead = parsed.createElement('thead');
    const parent = firstRow.parentElement;
    if (parent && parent.tagName === 'TBODY') {
      table.insertBefore(thead, parent);
      if (parent.children.length === 1) parent.remove();
    } else {
      table.insertBefore(thead, firstRow);
    }
    thead.appendChild(firstRow);
  }

  return root.innerHTML;
}

/**
 * Пагинация через Paged.js: настоящие страницы, колонтитулы и номера.
 * Библиотека грузится только в момент печати.
 */
export async function printWithPagedJs(options: PagedPrintOptions): Promise<void> {
  document.getElementById('paged-print-root')?.remove();

  const { Previewer } = await import('pagedjs');

  const container = document.createElement('div');
  container.id = 'paged-print-root';
  container.setAttribute('aria-hidden', 'true');
  document.body.appendChild(container);

  try {
    // Previewer ожидает DOM-узел: строку он трактует как CSS-селектор.
    const source = document.createElement('div');
    source.className = 'paged-source';
    source.innerHTML = preparePrintHtml(options.html);

    // Paged.js в Firefox бросает нефатальную ошибку из ResizeObserver
    // (findEndToken → nextSibling) при первой раскладке. Гасим только её.
    const ignorePagedResizeError = (event: ErrorEvent) => {
      if (
        event.message.includes('nextSibling') &&
        /(src-|pagedjs)/.test(event.filename ?? '')
      ) {
        event.preventDefault();
      }
    };
    window.addEventListener('error', ignorePagedResizeError);

    try {
      const previewer = new Previewer();
      // Строка в stylesheets трактуется как URL: передаём CSS объектом.
      const flow = await previewer.preview(
        source,
        [{ 'docflow-print.css': buildPrintCss(options) }],
        container,
      );

      // После пагинации страницы статичны: отключаем ResizeObserver,
      // чтобы смена media на print не запускала переверстку.
      for (const page of flow.pages as Array<{ removeListeners?: () => void }>) {
        try {
          page?.removeListeners?.();
        } catch {
          // Страница уже очищена.
        }
      }
    } finally {
      window.removeEventListener('error', ignorePagedResizeError);
    }

    document.body.classList.add('paged-printing');

    await new Promise<void>((resolve) => {
      let finished = false;
      const finish = () => {
        if (finished) return;
        finished = true;
        window.removeEventListener('afterprint', finish);
        resolve();
      };

      window.addEventListener('afterprint', finish, { once: true });
      setTimeout(finish, 60_000);
      window.print();
    });
  } finally {
    document.body.classList.remove('paged-printing');
    container.remove();
  }
}
