import type { FieldProps } from './kit';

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

/** Null for a moment no date can hold, e.g. in a year with six digits. */
export function fromDateInput(text: string, withTime: boolean): string | null {
  if (!text) return null;
  if (!withTime) return text;
  const date = new Date(text);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/** The browser's own date and time inputs draw no placeholder, so a text input takes their place. */
export const isPlaceholderOnly = (
  field: Pick<FieldProps<string>, 'value' | 'readOnly' | 'placeholder'>,
): boolean => field.readOnly && !field.value && !!field.placeholder;
