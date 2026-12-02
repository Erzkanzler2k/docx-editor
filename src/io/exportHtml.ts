import { escapeHtml } from './jsonToHtml';

/** Самостоятельный HTML-файл для скачивания. */
export function exportHtml(bodyHtml: string, title: string): string {
  const safeTitle = escapeHtml(title.trim() || 'Документ');
  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${safeTitle}</title>
<style>
  :root { color-scheme: light; }
  body {
    margin: 0 auto;
    max-width: 46rem;
    padding: 3rem 1.25rem 5rem;
    font-family: Calibri, Carlito, -apple-system, "Segoe UI", Roboto, Arial, sans-serif;
    font-size: 16px;
    line-height: 1.6;
    color: #16181c;
    background: #fff;
  }
  h1, h2, h3, h4 { line-height: 1.25; letter-spacing: -0.015em; margin: 1.2em 0 0.5em; }
  h1 { font-size: 2rem; }
  h2 { font-size: 1.5rem; }
  h3 { font-size: 1.2rem; }
  p { margin: 0 0 0.8em; }
  table { width: 100%; border-collapse: collapse; margin: 1em 0; }
  th, td { border: 1px solid #c5bfb2; padding: 6px 9px; vertical-align: top; text-align: left; }
  th { background: #f2f0ea; }
  img { max-width: 100%; height: auto; }
  blockquote { margin: 1em 0; padding-left: 1em; border-left: 3px solid #b9c6f5; color: #4b4f58; }
  pre { padding: 1em; background: #f2f0ea; border-radius: 8px; overflow-x: auto; }
  code { font-family: ui-monospace, Consolas, monospace; font-size: 0.9em; }
  ul[data-type="taskList"] { list-style: none; padding-left: 0.2em; }
  hr.page-break { border: 0; border-top: 1px dashed #c5bfb2; margin: 2em 0; }
  @media print { body { padding: 0; max-width: none; } }
</style>
</head>
<body>
${bodyHtml}
</body>
</html>`;
}
