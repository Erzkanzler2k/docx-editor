import { Editor, type JSONContent } from '@tiptap/core';
import { buildExtensions } from '../editor/extensions';

/**
 * Содержимое выделения как валидный документ.
 * HTML берём из ProseMirror (он умеет резать блоки и списки), затем
 * разбираем временным редактором в JSON.
 */
export function selectedContent(editor: Editor): JSONContent | null {
  const { empty, from, to } = editor.state.selection;
  if (empty || from >= to) return null;

  try {
    const slice = editor.state.selection.content();
    const { dom } = editor.view.serializeForClipboard(slice);
    const html = dom instanceof HTMLElement ? dom.innerHTML : String(dom);
    if (!html.trim()) return null;

    const temporary = new Editor({ extensions: buildExtensions(), content: html });
    const json = temporary.getJSON();
    temporary.destroy();

    return json.content && json.content.length > 0 ? json : null;
  } catch {
    return null;
  }
}
