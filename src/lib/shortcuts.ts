export type ShortcutAction =
  | 'find'
  | 'save'
  | 'open'
  | 'link'
  | 'pageBreak'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'h4'
  | 'paragraph'
  | 'bulletList'
  | 'orderedList'
  | 'alignLeft'
  | 'alignCenter'
  | 'alignRight'
  | 'alignJustify';

export interface ShortcutEvent {
  key: string;
  code?: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
  altKey?: boolean;
}

/**
 * Раскладка Word: цифры определяем по `code`, потому что Shift+1 даёт «!»
 * на большинстве раскладок.
 */
export function matchShortcut(event: ShortcutEvent): ShortcutAction | null {
  const mod = Boolean(event.ctrlKey || event.metaKey);
  if (!mod || event.altKey) return null;

  const key = event.key.toLowerCase();
  const code = event.code ?? '';

  if (!event.shiftKey) {
    switch (key) {
      case 'f':
        return 'find';
      case 's':
        return 'save';
      case 'o':
        return 'open';
      case 'k':
        return 'link';
      case 'enter':
        return 'pageBreak';
      case 'e':
        return 'alignCenter';
      case 'l':
        return 'alignLeft';
      case 'r':
        return 'alignRight';
      case 'j':
        return 'alignJustify';
      default:
        break;
    }
    if (code === 'Digit0' || key === '0') return 'paragraph';
    return null;
  }

  if (code === 'Digit1' || key === '!' || key === '1') return 'h1';
  if (code === 'Digit2' || key === '@' || key === '2') return 'h2';
  if (code === 'Digit3' || key === '#' || key === '3') return 'h3';
  if (code === 'Digit4' || key === '$' || key === '4') return 'h4';
  if (code === 'Digit7' || key === '7') return 'orderedList';
  if (code === 'Digit8' || key === '8') return 'bulletList';

  return null;
}
