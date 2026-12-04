import { Extension, Node, mergeAttributes } from '@tiptap/core';
import type { Node as PMNode } from '@tiptap/pm/model';
import { CellSelection, TableMap } from '@tiptap/pm/tables';
import StarterKit from '@tiptap/starter-kit';
import { TextAlign } from '@tiptap/extension-text-align';
import { TextStyle } from '@tiptap/extension-text-style';
import { Color } from '@tiptap/extension-color';
import { FontFamily } from '@tiptap/extension-font-family';
import { Highlight } from '@tiptap/extension-highlight';
import { Image } from '@tiptap/extension-image';
import { Table, TableRow, TableHeader, TableCell } from '@tiptap/extension-table';
import { TaskList } from '@tiptap/extension-task-list';
import { TaskItem } from '@tiptap/extension-task-item';
import { Superscript } from '@tiptap/extension-superscript';
import { Subscript } from '@tiptap/extension-subscript';
import { Placeholder } from '@tiptap/extension-placeholder';
import { CharacterCount } from '@tiptap/extension-character-count';
import { FindReplace } from './findReplace';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    fontSize: {
      setFontSize: (size: string) => ReturnType;
      unsetFontSize: () => ReturnType;
    };
    indent: {
      increaseIndent: () => ReturnType;
      decreaseIndent: () => ReturnType;
    };
    pageBreak: {
      setPageBreak: () => ReturnType;
    };
    docflowLineHeight: {
      setLineHeight: (value: string) => ReturnType;
    };
    docflowTableSelect: {
      selectRow: () => ReturnType;
      selectColumn: () => ReturnType;
    };
  }
}

/** Размер шрифта хранится в textStyle, чтобы не плодить лишние марки. */
export const FontSize = Extension.create({
  name: 'fontSize',
  addGlobalAttributes() {
    return [
      {
        types: ['textStyle'],
        attributes: {
          fontSize: {
            default: null,
            parseHTML: (element) => element.style.fontSize || null,
            renderHTML: (attributes) =>
              attributes.fontSize ? { style: `font-size: ${String(attributes.fontSize)}` } : {},
          },
        },
      },
    ];
  },
  addCommands() {
    return {
      setFontSize:
        (size: string) =>
        ({ chain }) =>
          chain().setMark('textStyle', { fontSize: size }).run(),
      unsetFontSize:
        () =>
        ({ chain }) =>
          chain().setMark('textStyle', { fontSize: null }).removeEmptyTextStyle().run(),
    };
  },
});

/** Абзацный отступ — margin-left в кратных 24px шагах. */
export const Indent = Extension.create<{ types: string[]; max: number; step: number }>({
  name: 'indent',
  addOptions() {
    return { types: ['paragraph', 'heading'], max: 8, step: 24 };
  },
  addGlobalAttributes() {
    return [
      {
        types: this.options.types,
        attributes: {
          indent: {
            default: 0,
            parseHTML: (element) => {
              const raw = element.getAttribute('data-indent');
              const parsed = raw ? Number.parseInt(raw, 10) : 0;
              return Number.isFinite(parsed) ? parsed : 0;
            },
            renderHTML: (attributes) => {
              const indent = Number(attributes.indent ?? 0);
              if (!indent) return {};
              return {
                'data-indent': String(indent),
                style: `margin-left: ${indent * this.options.step}px`,
              };
            },
          },
        },
      },
    ];
  },
  addKeyboardShortcuts() {
    const apply = (direction: 1 | -1) => () => {
      const { $from } = this.editor.state.selection;
      if (!this.options.types.includes($from.parent.type.name)) return false;
      // В списках Tab должен уходить в стандартную логику вложенности.
      for (let depth = $from.depth; depth > 0; depth -= 1) {
        if ($from.node(depth).type.name === 'listItem') return false;
      }
      return direction > 0 ? this.editor.commands.increaseIndent() : this.editor.commands.decreaseIndent();
    };
    return { Tab: apply(1), 'Shift-Tab': apply(-1) };
  },
  addCommands() {
    return {
      increaseIndent:
        () =>
        ({ state, commands }) => {
          const type = state.selection.$from.parent.type.name;
          if (!this.options.types.includes(type)) return false;
          const current = Number(state.selection.$from.parent.attrs.indent ?? 0);
          return commands.updateAttributes(type, {
            indent: Math.min(this.options.max, current + 1),
          });
        },
      decreaseIndent:
        () =>
        ({ state, commands }) => {
          const type = state.selection.$from.parent.type.name;
          if (!this.options.types.includes(type)) return false;
          const current = Number(state.selection.$from.parent.attrs.indent ?? 0);
          return commands.updateAttributes(type, { indent: Math.max(0, current - 1) });
        },
    };
  },
});

/** Выделение всей строки или колонки таблицы (в Tiptap таких команд нет). */
export const TableSelect = Extension.create({
  name: 'docflowTableSelect',
  addCommands() {
    const selectRect =
      (axis: 'row' | 'column') =>
      ({
        state,
        dispatch,
      }: {
        state: import('@tiptap/pm/state').EditorState;
        dispatch?: (tr: import('@tiptap/pm/state').Transaction) => void;
      }) => {
        const { $from } = state.selection;

        let tableDepth = -1;
        let cellDepth = -1;
        for (let depth = $from.depth; depth > 0; depth -= 1) {
          const name = $from.node(depth).type.name;
          if (name === 'table') tableDepth = depth;
          if (name === 'tableCell' || name === 'tableHeader') cellDepth = depth;
        }
        if (tableDepth < 0 || cellDepth < 0) return false;

        const table = $from.node(tableDepth);
        const tableStart = $from.before(tableDepth);
        const cellStart = $from.before(cellDepth);
        const map = TableMap.get(table);

        // Смещения в TableMap отсчитываются от начала таблицы; проверяем
        // оба варианта базы, чтобы не зависеть от версии prosemirror-tables.
        let rect: { left: number; top: number; right: number; bottom: number } | null = null;
        let base = 0;
        for (const candidate of [cellStart - tableStart, cellStart - tableStart - 1]) {
          try {
            rect = map.findCell(candidate);
            base = cellStart - candidate;
            break;
          } catch {
            rect = null;
          }
        }
        if (!rect) return false;

        const area =
          axis === 'row'
            ? { left: 0, right: map.width, top: rect.top, bottom: rect.bottom }
            : { left: rect.left, right: rect.right, top: 0, bottom: map.height };

        const cells = map.cellsInRect(area);
        const first = cells[0];
        const last = cells[cells.length - 1];
        if (first === undefined || last === undefined) return false;

        if (dispatch) {
          const selection = CellSelection.create(state.doc, base + first, base + last);
          dispatch(state.tr.setSelection(selection));
        }
        return true;
      };

    return {
      selectRow: () => selectRect('row'),
      selectColumn: () => selectRect('column'),
    };
  },
});

/** Межстрочный интервал абзаца — хранится в JSON и уходит в .docx. */
export const LineHeight = Extension.create({
  name: 'lineHeight',
  addGlobalAttributes() {
    return [
      {
        types: ['paragraph', 'heading'],
        attributes: {
          lineHeight: {
            default: null,
            parseHTML: (element) => element.style.lineHeight || null,
            renderHTML: (attributes) =>
              attributes.lineHeight
                ? { style: `line-height: ${String(attributes.lineHeight)}` }
                : {},
          },
        },
      },
    ];
  },
  addCommands() {
    return {
      setLineHeight:
        (value: string) =>
        ({ state, commands }) => {
          const type = state.selection.$from.parent.type.name;
          if (type !== 'paragraph' && type !== 'heading') return false;
          return commands.updateAttributes(type, { lineHeight: value || null });
        },
    };
  },
});

/** Разрыв страницы: атомарный блок, в печати даёт break-after: page. */
export const PageBreak = Node.create({
  name: 'pageBreak',
  group: 'block',
  atom: true,
  selectable: true,
  parseHTML() {
    return [{ tag: 'div[data-page-break]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes, { class: 'page-break', 'data-page-break': 'true' })];
  },
  addCommands() {
    return {
      setPageBreak:
        () =>
        ({ commands }) =>
          commands.insertContent({ type: this.name }),
    };
  },
});

/** Картинка с атрибутом ширины и ручкой для изменения размера мышью. */
export const ResizableImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      width: {
        default: null,
        parseHTML: (element) => element.getAttribute('width') || element.style.width || null,
        renderHTML: (attributes) =>
          attributes.width ? { style: `width: ${String(attributes.width)}` } : {},
      },
    };
  },

  addNodeView() {
    return ({ node, editor, getPos }) => {
      const wrapper = document.createElement('div');
      wrapper.className = 'image-node';

      const img = document.createElement('img');
      img.draggable = false;

      const handle = document.createElement('span');
      handle.className = 'image-node__handle';
      handle.setAttribute('aria-hidden', 'true');
      handle.setAttribute('contenteditable', 'false');

      let current: PMNode = node;

      const apply = (next: PMNode) => {
        current = next;
        img.src = String(next.attrs.src ?? '');
        img.alt = String(next.attrs.alt ?? '');

        const width = next.attrs.width ? String(next.attrs.width) : '';
        // Процент считается от ширины листа, поэтому задаём её обёртке.
        wrapper.style.width = width || 'fit-content';
        img.style.width = width ? '100%' : '';
      };

      const updateWidth = (width: number) => {
        const pos = typeof getPos === 'function' ? getPos() : undefined;
        if (typeof pos !== 'number') return;
        const tr = editor.state.tr.setNodeMarkup(pos, undefined, {
          ...current.attrs,
          width: `${Math.round(width)}px`,
        });
        editor.view.dispatch(tr);
      };

      let start: { x: number; width: number } | null = null;

      handle.addEventListener('pointerdown', (event) => {
        const pointer = event as PointerEvent;
        pointer.preventDefault();
        pointer.stopPropagation();
        start = { x: pointer.clientX, width: wrapper.getBoundingClientRect().width };
        handle.setPointerCapture?.(pointer.pointerId);
      });

      handle.addEventListener('pointermove', (event) => {
        if (!start) return;
        const pointer = event as PointerEvent;
        const max = wrapper.parentElement?.clientWidth ?? 1200;
        const width = Math.min(
          Math.max(80, start.width + pointer.clientX - start.x),
          Math.max(80, max),
        );
        updateWidth(width);
      });

      const stop = () => {
        start = null;
      };
      handle.addEventListener('pointerup', stop);
      handle.addEventListener('pointercancel', stop);

      apply(node);
      wrapper.append(img, handle);

      return {
        dom: wrapper,
        update: (updated: PMNode) => {
          if (updated.type.name !== node.type.name) return false;
          apply(updated);
          return true;
        },
        stopEvent: (event: Event) => event.target === handle,
      };
    };
  },
});

export function buildExtensions() {
  return [
    StarterKit.configure({
      heading: { levels: [1, 2, 3, 4] },
      link: {
        openOnClick: false,
        autolink: true,
        linkOnPaste: true,
        HTMLAttributes: { rel: 'noopener noreferrer nofollow', target: '_blank' },
      },
      codeBlock: { HTMLAttributes: { spellcheck: 'false' } },
    }),
    TextStyle,
    Color,
    FontFamily,
    FontSize,
    Highlight.configure({ multicolor: true }),
    TextAlign.configure({ types: ['heading', 'paragraph'] }),
    Indent,
    LineHeight,
    TableSelect,
    PageBreak,
    ResizableImage.configure({ inline: false, allowBase64: true }),
    Table.configure({ resizable: true, allowTableNodeSelection: true }),
    TableRow,
    TableHeader,
    TableCell,
    TaskList,
    TaskItem.configure({ nested: true }),
    Superscript,
    Subscript,
    Placeholder.configure({
      placeholder: 'Начните печатать или вставьте текст из Word…',
    }),
    CharacterCount,
    FindReplace,
  ];
}
