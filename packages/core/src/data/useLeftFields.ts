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

interface Visits {
  focused: string | null;
  /** Logical names of the fields the user has been in. */
  visited: string[];
}

const NO_VISITS: Visits = { focused: null, visited: [] };

export function useLeftFields(): LeftFields {
  const [visits, setVisits] = useState(NO_VISITS);
  const settled = useDebounced(visits, SETTLE_TIME);
  const [seen, setSeen] = useState(settled);
  const [left, setLeft] = useState<ReadonlySet<string>>(new Set());
  if (settled !== seen) {
    setSeen(settled);
    setLeft(new Set([...left, ...settled.visited.filter((name) => name !== settled.focused)]));
  }
  return {
    left,
    setFocus: ({ logicalName: name }, hasFocus) =>
      setVisits(({ focused, visited }) => {
        if (hasFocus) return { focused: name, visited: [...new Set([...visited, name])] };
        return { focused: focused === name ? null : focused, visited };
      }),
  };
}
