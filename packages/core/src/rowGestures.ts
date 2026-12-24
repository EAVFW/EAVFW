import type { SelectionGesture } from './kit';

interface ModifierKeys {
  metaKey: boolean;
  ctrlKey: boolean;
  shiftKey: boolean;
}

type KeyPress = ModifierKeys & { key: string };

/**
 * What the keyboard does to the selection and the focus.
 * - `select`, as in `@eavfw/apps`: moving to a row selects it, and Space does what a click does.
 *   The rows are one tab stop with all that is in them: Left and Right go to the links, and
 *   ArrowUp from the first row to the header. PageUp and PageDown move a page, and a row is
 *   selected as soon as a mouse button is pressed on it.
 * - `focus`: moving leaves the selection alone, and Space turns the row on or off. Tab goes to
 *   what is in the row.
 */
export type RowKeyboard = 'select' | 'focus';

const isCommand = (event: ModifierKeys): boolean => event.ctrlKey || event.metaKey;

/** What a click on a row means for the selection. */
export function clickGesture(event: ModifierKeys, rowId: string): SelectionGesture {
  if (event.shiftKey) return { kind: isCommand(event) ? 'addRange' : 'range', id: rowId };
  return { kind: isCommand(event) ? 'toggle' : 'only', id: rowId };
}

/** What a click on the checkbox of a row means: with Shift the same as on the row. */
export const checkGesture = (event: ModifierKeys, rowId: string): SelectionGesture =>
  event.shiftKey ? clickGesture(event, rowId) : { kind: 'toggle', id: rowId };

/**
 * The row a key moves to: the same row at either end, null when the key does not move.
 *
 * @param pageRows - How far PageUp and PageDown move; null when they do not.
 */
export function rowAfterKey(
  key: string,
  rowId: string,
  rowIds: string[],
  pageRows: number | null,
): string | null {
  const index = rowIds.indexOf(rowId);
  const last = rowIds.length - 1;
  const page = pageRows && {
    PageDown: Math.min(index + pageRows, last),
    PageUp: Math.max(index - pageRows, 0),
  };
  const target = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: last, ...page }[key];
  return target === undefined ? null : (rowIds[target] ?? rowId);
}

/** What moving to a row means for the selection. */
export function moveGesture(
  event: ModifierKeys,
  rowId: string,
  keyboard: RowKeyboard,
): SelectionGesture {
  if (isCommand(event)) return { kind: 'anchor', id: rowId };
  if (event.shiftKey) return { kind: 'range', id: rowId };
  return { kind: keyboard === 'select' ? 'only' : 'anchor', id: rowId };
}

/** What Space on a row means for the selection. */
export const spaceGesture = (
  event: ModifierKeys,
  rowId: string,
  keyboard: RowKeyboard,
): SelectionGesture =>
  keyboard === 'select' ? clickGesture(event, rowId) : { kind: 'toggle', id: rowId };

/** Escape and Ctrl+A, wherever in the row the focus is. */
export function listGesture(event: KeyPress, hasSelection: boolean): SelectionGesture | null {
  if (event.key === 'Escape') return hasSelection ? { kind: 'clear' } : null;
  return event.key.toLowerCase() === 'a' && isCommand(event) ? { kind: 'all' } : null;
}
