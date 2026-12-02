import { Extension } from '@tiptap/core';
import type { Node as PMNode } from '@tiptap/pm/model';
import { Plugin, PluginKey, TextSelection } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';

export interface TextMatch {
  start: number;
  end: number;
}

export interface FindMatch {
  from: number;
  to: number;
}

export interface FindReplaceState {
  query: string;
  caseSensitive: boolean;
  wholeWord: boolean;
  matches: FindMatch[];
  currentIndex: number;
}

const WORD_CHAR = /[\p{L}\p{N}_]/u;

export const FindReplaceKey = new PluginKey<FindReplaceState>('findReplace');

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Все вхождения запроса в строке. Пустой запрос ничего не находит. */
export function findTextMatches(
  text: string,
  query: string,
  caseSensitive = false,
  wholeWord = false,
): TextMatch[] {
  if (!query) return [];
  const regex = new RegExp(escapeRegex(query), caseSensitive ? 'g' : 'gi');
  const matches: TextMatch[] = [];
  let match = regex.exec(text);
  while (match) {
    const start = match.index;
    const end = start + match[0].length;
    const before = start > 0 ? text[start - 1] ?? '' : '';
    const after = end < text.length ? text[end] ?? '' : '';
    const fitsWordBoundary =
      !wholeWord || (!WORD_CHAR.test(before) && !WORD_CHAR.test(after));

    if (fitsWordBoundary) matches.push({ start, end });
    if (match[0].length === 0) regex.lastIndex += 1;
    match = regex.exec(text);
  }
  return matches;
}

interface TextSegment {
  /** Абсолютная позиция начала текстового узла в документе. */
  docStart: number;
  /** Смещение узла в «плоской» строке блока. */
  flatStart: number;
  length: number;
}

function flatOffsetToPos(segments: TextSegment[], offset: number): number | null {
  for (const segment of segments) {
    if (offset < segment.flatStart + segment.length) {
      return segment.docStart + (offset - segment.flatStart);
    }
  }

  const last = segments[segments.length - 1];
  if (last && offset === last.flatStart + last.length) {
    return last.docStart + last.length;
  }
  return null;
}

/**
 * Ищет по «плоскому» тексту каждого текстового блока, поэтому фраза,
 * разбитая жирным или курсивом, находится как одно совпадение.
 * Через границу абзацев поиск не идёт.
 */
function collectMatches(
  doc: PMNode,
  query: string,
  caseSensitive: boolean,
  wholeWord: boolean,
): FindMatch[] {
  if (!query) return [];
  const matches: FindMatch[] = [];

  doc.descendants((node, pos) => {
    if (!node.isTextblock) return;

    let flat = '';
    const segments: TextSegment[] = [];

    node.forEach((child, offset) => {
      if (child.isText && child.text) {
        segments.push({
          docStart: pos + 1 + offset,
          flatStart: flat.length,
          length: child.text.length,
        });
        flat += child.text;
      } else if (child.type.name === 'hardBreak') {
        flat += '\n';
      }
    });

    if (!flat) return;

    for (const found of findTextMatches(flat, query, caseSensitive, wholeWord)) {
      const from = flatOffsetToPos(segments, found.start);
      const to = flatOffsetToPos(segments, found.end);
      if (from !== null && to !== null && to > from) {
        matches.push({ from, to });
      }
    }
  });

  return matches;
}

function buildState(
  query: string,
  caseSensitive: boolean,
  wholeWord: boolean,
  matches: FindMatch[],
  currentIndex: number,
): FindReplaceState {
  const clamped = matches.length === 0 ? -1 : Math.min(currentIndex, matches.length - 1);
  return { query, caseSensitive, wholeWord, matches, currentIndex: clamped };
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    findReplace: {
      setSearchQuery: (query: string, caseSensitive?: boolean, wholeWord?: boolean) => ReturnType;
      findNext: () => ReturnType;
      findPrev: () => ReturnType;
      replaceCurrent: (replacement: string) => ReturnType;
      replaceAll: (replacement: string) => ReturnType;
      clearSearch: () => ReturnType;
    };
  }
}

export const FindReplace = Extension.create({
  name: 'findReplace',

  addProseMirrorPlugins() {
    return [
      new Plugin<FindReplaceState>({
        key: FindReplaceKey,
        state: {
          init: () => buildState('', false, false, [], -1),
          apply: (tr, previous, _oldState, newState) => {
            const meta = tr.getMeta(FindReplaceKey) as
              | { type: 'query'; query: string; caseSensitive: boolean; wholeWord: boolean }
              | { type: 'current'; index: number }
              | { type: 'clear' }
              | undefined;

            if (meta?.type === 'clear') {
              return buildState('', false, false, [], -1);
            }

            if (meta?.type === 'query') {
              const matches = collectMatches(
                newState.doc,
                meta.query,
                meta.caseSensitive,
                meta.wholeWord,
              );
              return buildState(meta.query, meta.caseSensitive, meta.wholeWord, matches, -1);
            }

            if (tr.docChanged) {
              const matches = collectMatches(
                newState.doc,
                previous.query,
                previous.caseSensitive,
                previous.wholeWord,
              );
              return buildState(
                previous.query,
                previous.caseSensitive,
                previous.wholeWord,
                matches,
                previous.currentIndex,
              );
            }

            if (meta?.type === 'current') {
              return buildState(
                previous.query,
                previous.caseSensitive,
                previous.wholeWord,
                previous.matches,
                meta.index,
              );
            }

            return previous;
          },
        },
        props: {
          decorations(state) {
            const pluginState = FindReplaceKey.getState(state);
            if (!pluginState || pluginState.matches.length === 0) return null;

            const decorations = pluginState.matches.map((match, index) =>
              Decoration.inline(match.from, match.to, {
                class:
                  index === pluginState.currentIndex
                    ? 'find-match find-match--current'
                    : 'find-match',
              }),
            );
            return DecorationSet.create(state.doc, decorations);
          },
        },
      }),
    ];
  },

  addCommands() {
    return {
      setSearchQuery:
        (query: string, caseSensitive = false, wholeWord = false) =>
        ({ tr, dispatch }) => {
          if (dispatch) {
            tr.setMeta(FindReplaceKey, { type: 'query', query, caseSensitive, wholeWord });
          }
          return true;
        },

      clearSearch:
        () =>
        ({ tr, dispatch }) => {
          if (dispatch) tr.setMeta(FindReplaceKey, { type: 'clear' });
          return true;
        },

      findNext:
        () =>
        ({ state, tr, dispatch }) => {
          const current = FindReplaceKey.getState(state);
          if (!current || current.matches.length === 0) return false;
          const index = (current.currentIndex + 1) % current.matches.length;
          const match = current.matches[index];
          if (!match) return false;

          if (dispatch) {
            tr.setMeta(FindReplaceKey, { type: 'current', index });
            tr.setSelection(TextSelection.create(tr.doc, match.from, match.to));
            tr.scrollIntoView();
          }
          return true;
        },

      findPrev:
        () =>
        ({ state, tr, dispatch }) => {
          const current = FindReplaceKey.getState(state);
          if (!current || current.matches.length === 0) return false;
          const index =
            (current.currentIndex - 1 + current.matches.length) % current.matches.length;
          const match = current.matches[index];
          if (!match) return false;

          if (dispatch) {
            tr.setMeta(FindReplaceKey, { type: 'current', index });
            tr.setSelection(TextSelection.create(tr.doc, match.from, match.to));
            tr.scrollIntoView();
          }
          return true;
        },

      replaceCurrent:
        (replacement: string) =>
        ({ state, tr, dispatch }) => {
          const current = FindReplaceKey.getState(state);
          if (!current || current.matches.length === 0) return false;
          const index = current.currentIndex < 0 ? 0 : current.currentIndex;
          const match = current.matches[index];
          if (!match) return false;

          if (dispatch) {
            tr.insertText(replacement, match.from, match.to);
            tr.setMeta(FindReplaceKey, { type: 'current', index });
          }
          return true;
        },

      replaceAll:
        (replacement: string) =>
        ({ state, tr, dispatch }) => {
          const current = FindReplaceKey.getState(state);
          if (!current || current.matches.length === 0) return false;

          if (dispatch) {
            // С конца, чтобы не сдвигать ещё не обработанные позиции.
            for (let i = current.matches.length - 1; i >= 0; i -= 1) {
              const match = current.matches[i];
              if (match) tr.insertText(replacement, match.from, match.to);
            }
            tr.setMeta(FindReplaceKey, { type: 'current', index: -1 });
          }
          return true;
        },
    };
  },
});
