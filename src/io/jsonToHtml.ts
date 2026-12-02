import type { JSONContent } from '@tiptap/core';

const ALIGN_STYLE: Record<string, string> = {
  left: 'left',
  center: 'center',
  right: 'right',
  justify: 'justify',
};

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function styleFor(node: JSONContent): string {
  const attrs = node.attrs ?? {};
  const styles: string[] = [];
  if (attrs.textAlign && ALIGN_STYLE[String(attrs.textAlign)]) {
    styles.push(`text-align: ${ALIGN_STYLE[String(attrs.textAlign)]}`);
  }
  const indent = Number(attrs.indent ?? 0);
  if (indent > 0) styles.push(`margin-left: ${indent * 24}px`);
  return styles.length ? ` style="${styles.join('; ')}"` : '';
}

function markStyles(marks: JSONContent['marks'] = []): { css: string; link?: string } {
  const css: string[] = [];
  let link: string | undefined;
  for (const mark of marks) {
    switch (mark.type) {
      case 'bold':
        css.push('font-weight: 700');
        break;
      case 'italic':
        css.push('font-style: italic');
        break;
      case 'underline':
        css.push('text-decoration: underline');
        break;
      case 'strike':
        css.push('text-decoration: line-through');
        break;
      case 'code':
        css.push('font-family: monospace; background: #f2f2f2');
        break;
      case 'highlight':
        css.push(`background: ${String(mark.attrs?.color ?? '#ffe58a')}`);
        break;
      case 'textStyle': {
        if (mark.attrs?.color) css.push(`color: ${String(mark.attrs.color)}`);
        if (mark.attrs?.fontSize) css.push(`font-size: ${String(mark.attrs.fontSize)}`);
        if (mark.attrs?.fontFamily) css.push(`font-family: ${String(mark.attrs.fontFamily)}`);
        break;
      }
      case 'link':
        link = String(mark.attrs?.href ?? '');
        break;
      default:
        break;
    }
  }
  return { css: css.join('; '), link };
}

function inlineToHtml(nodes: JSONContent[] = []): string {
  return nodes
    .map((node) => {
      if (node.type === 'hardBreak') return '<br>';
      if (node.type === 'text') {
        const { css, link } = markStyles(node.marks);
        const inner = escapeHtml(node.text ?? '');
        const styled = css ? `<span style="${css}">${inner}</span>` : inner;
        return link
          ? `<a href="${escapeHtml(link)}" target="_blank" rel="noopener noreferrer nofollow">${styled}</a>`
          : styled;
      }
      return inlineToHtml(node.content);
    })
    .join('');
}

function blocksToHtml(nodes: JSONContent[] = [], listDepth = 0): string {
  return nodes.map((node) => blockToHtml(node, listDepth)).join('\n');
}

function blockToHtml(node: JSONContent, listDepth: number): string {
  switch (node.type) {
    case 'paragraph':
      return `<p${styleFor(node)}>${inlineToHtml(node.content)}</p>`;
    case 'heading': {
      const level = Math.min(4, Math.max(1, Number(node.attrs?.level ?? 1)));
      return `<h${level}${styleFor(node)}>${inlineToHtml(node.content)}</h${level}>`;
    }
    case 'blockquote':
      return `<blockquote>${blocksToHtml(node.content, listDepth)}</blockquote>`;
    case 'codeBlock': {
      const text = (node.content ?? []).map((child) => child.text ?? '').join('');
      return `<pre><code>${escapeHtml(text)}</code></pre>`;
    }
    case 'horizontalRule':
      return '<hr>';
    case 'pageBreak':
      return '<hr class="page-break" data-page-break="true">';
    case 'image':
      return `<p><img src="${escapeHtml(String(node.attrs?.src ?? ''))}" alt="${escapeHtml(
        String(node.attrs?.alt ?? ''),
      )}"></p>`;
    case 'bulletList':
    case 'orderedList':
    case 'taskList': {
      const tag = node.type === 'orderedList' ? 'ol' : 'ul';
      const items = (node.content ?? [])
        .map((item) => listItemToHtml(item, listDepth))
        .join('');
      return `<${tag}>${items}</${tag}>`;
    }
    case 'table':
      return tableToHtml(node);
    case 'listItem':
      return listItemToHtml(node, listDepth);
    default:
      return node.content ? blocksToHtml(node.content, listDepth) : '';
  }
}

function listItemToHtml(node: JSONContent, depth: number): string {
  const children = node.content ?? [];
  const inline = children.filter((child) => child.type === 'paragraph');
  const nested = children.filter((child) => child.type !== 'paragraph');
  const prefix =
    node.attrs?.checked === true ? '☑ ' : node.attrs?.checked === false ? '☐ ' : '';
  const body = inline.map((child) => inlineToHtml(child.content)).join('<br>');
  const nestedHtml = nested.length ? blocksToHtml(nested, depth + 1) : '';
  return `<li>${prefix}${body}${nestedHtml}</li>`;
}

function tableToHtml(node: JSONContent): string {
  const rows = (node.content ?? []).map((row) => {
    const cells = (row.content ?? []).map((cell) => {
      const tag = cell.type === 'tableHeader' ? 'th' : 'td';
      const content = blocksToHtml(cell.content);
      return `<${tag}>${content}</${tag}>`;
    });
    return `<tr>${cells.join('')}</tr>`;
  });
  return `<table>${rows.join('')}</table>`;
}

/** Сериализация ProseMirror JSON в переносимый HTML. */
export function jsonToHtml(doc: JSONContent): string {
  if (!doc.content || doc.content.length === 0) return '<p></p>';
  return blocksToHtml(doc.content);
}
