import type { SelectionGesture } from './kit';

interface ModifierKeys {
  metaKey: boolean;
  ctrlKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
}

/** Leave ctrl/cmd/middle clicks to the browser, so links open in a new tab. */
export const isPlainClick = (event: ModifierKeys & { button: number }): boolean =>
  event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

/** What a click on a row means for the selection. */
export function clickGesture(event: ModifierKeys, rowId: string): SelectionGesture {
  if (event.shiftKey) return { kind: 'range', id: rowId };
  if (event.ctrlKey || event.metaKey) return { kind: 'toggle', id: rowId };
  return { kind: 'only', id: rowId };
}

/** What a key on a focused row means for the selection; null when nothing. */
export function keyGesture(
  event: ModifierKeys & { key: string },
  rowId: string,
): SelectionGesture | null {
  if (event.key === ' ') return { kind: 'toggle', id: rowId };
  if (event.key === 'Escape') return { kind: 'clear' };
  const isSelectAll = event.key.toLowerCase() === 'a' && (event.ctrlKey || event.metaKey);
  return isSelectAll ? { kind: 'all' } : null;
}

const pad = (value: number): string => String(value).padStart(2, '0');

/** Stored value to what `<input type="date">` and `datetime-local` accept. */
export function toDateInput(value: string | null, withTime: boolean): string {
  if (!value) return '';
  if (!withTime) return value.slice(0, 10);
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  // The browser empties the field while a year is typed if it is not four digits.
  const year = String(date.getFullYear()).padStart(4, '0');
  const day = `${year}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  return `${day}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function fromDateInput(text: string, withTime: boolean): string | null {
  if (!text) return null;
  return withTime ? new Date(text).toISOString() : text;
}
