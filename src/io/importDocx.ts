import DOMPurify from 'dompurify';
import mammoth from 'mammoth';

export interface ImportResult {
  html: string;
  warnings: string[];
}

/** HTML из чужого .docx — недоверенный ввод: чистим до вставки в редактор. */
export function sanitizeImportedHtml(dirty: string): string {
  return DOMPurify.sanitize(dirty, {
    USE_PROFILES: { html: true },
    FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'form', 'input', 'button'],
    FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover', 'srcdoc'],
    ADD_ATTR: ['target'],
  });
}

export async function importDocx(source: ArrayBuffer | File): Promise<ImportResult> {
  const arrayBuffer = source instanceof ArrayBuffer ? source : await source.arrayBuffer();
  // В браузере mammoth ждёт arrayBuffer, в Node (тесты) — buffer.
  const input =
    typeof Buffer !== 'undefined' ? { buffer: Buffer.from(arrayBuffer) } : { arrayBuffer };
  const result = await mammoth.convertToHtml(
    input,
    {
      styleMap: [
        "p[style-name='Title'] => h1:fresh",
        "p[style-name='Subtitle'] => h2:fresh",
      ],
    },
  );

  return {
    html: sanitizeImportedHtml(result.value),
    warnings: result.messages.map((message) => message.message),
  };
}

export function htmlToPlainText(html: string): string {
  const container = document.createElement('div');
  container.innerHTML = html;
  return (container.textContent ?? '').replace(/\s+/g, ' ').trim();
}
