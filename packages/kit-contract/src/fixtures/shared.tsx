import { useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import type { FieldProps } from '@eavfw/core/kit';

export interface KeepProps<T> {
  initial: T;
  children: (value: T, setValue: (value: T) => void) => ReactNode;
}

/** Holds the value of a controlled part, as the core would. */
export function Keep<T>({ initial, children }: KeepProps<T>) {
  const [value, setValue] = useState(initial);
  return <>{children(value, setValue)}</>;
}

/** Gives a part the room it would have on a page. */
export function Box({ children, ...style }: CSSProperties & { children: ReactNode }) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        minWidth: 0,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

export function makeField<T>(
  id: string,
  label: string,
  value: T | null,
  onChange: (value: T | null) => void,
): FieldProps<T> {
  return {
    id,
    label,
    isLabelHidden: false,
    description: null,
    placeholder: null,
    required: false,
    readOnly: false,
    errors: [],
    value,
    onChange,
  };
}

export const LONG_WORD = 'Biblioteksudlånsafdelingsmedarbejderforening';
export const LONG_TEXT =
  'En meget lang tekst, som ikke kan stå på en enkelt linje, og som derfor viser, om resten af siden bliver på sin plads, når der er mere at sige, end der er plads til.';
