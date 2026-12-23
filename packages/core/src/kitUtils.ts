import { useEffect, useState } from 'react';
import type { MouseEvent } from 'react';

import type { NumberFieldProps } from './kit';

/** Leave ctrl/cmd/middle clicks to the browser, so links open in a new tab. */
export const isPlainClick = (event: MouseEvent): boolean =>
  event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

const pad = (value: number): string => String(value).padStart(2, '0');

/** Stored value to what `<input type="date">` and `datetime-local` accept. */
export function toDateInput(value: string | null, withTime: boolean): string {
  if (!value) return '';
  if (!withTime) return value.slice(0, 10);
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  return `${day}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function fromDateInput(text: string, withTime: boolean): string | null {
  if (!text) return null;
  return withTime ? new Date(text).toISOString() : text;
}

/** Keep half-typed numbers such as `1.` or `-` in the input. */
export function useNumberText({
  value,
  onChange,
  integer,
}: Pick<NumberFieldProps, 'value' | 'onChange' | 'integer'>): [string, (text: string) => void] {
  const [text, setText] = useState(value === null ? '' : String(value));
  useEffect(() => {
    setText((current) =>
      current !== '' && Number(current) === value ? current : value === null ? '' : String(value),
    );
  }, [value]);
  return [
    text,
    (next) => {
      setText(next);
      const parsed = integer ? Math.trunc(Number(next)) : Number(next);
      onChange(next === '' || Number.isNaN(parsed) ? null : parsed);
    },
  ];
}
