import type { SelectionGesture } from './kit';

interface ModifierKeys {
  metaKey: boolean;
  ctrlKey: boolean;
  shiftKey: boolean;
}

type KeyPress = ModifierKeys & { key: string };

/**
 * What the keyboard does to the selection.
 * - `select`: moving to a row selects it, and Space does what a click does.
 * - `focus`: moving leaves the selection alone, and Space turns the row on or off.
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

/** The row a key moves to: the same row at either end, null when the key does not move. */
export function rowAfterKey(key: string, rowId: string, rowIds: string[]): string | null {
  const index = rowIds.indexOf(rowId);
  const target = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: rowIds.length - 1 }[key];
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
