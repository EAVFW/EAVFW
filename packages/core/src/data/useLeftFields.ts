import { useState } from 'react';

import type { FieldModel } from '../model/types';
import { useDebounced } from './useDebounced';

/** Long enough for a click on a button below, before an error moves it. */
const SETTLE_TIME = 300;

export interface LeftFields {
  setFocus: (field: FieldModel, hasFocus: boolean) => void;
  /** Logical names of the fields the user has been in and gone on from. */
  left: ReadonlySet<string>;
}

export function useLeftFields(): LeftFields {
  const [focused, setFocused] = useState<string | null>(null);
  const settled = useDebounced(focused, SETTLE_TIME);
  const [last, setLast] = useState(settled);
  const [left, setLeft] = useState<ReadonlySet<string>>(new Set());
  if (settled !== last) {
    setLast(settled);
    if (last) setLeft(new Set([...left, last]));
  }
  return {
    left,
    setFocus: ({ logicalName }, hasFocus) =>
      setFocused((old) => {
        if (hasFocus) return logicalName;
        return old === logicalName ? null : old;
      }),
  };
}
