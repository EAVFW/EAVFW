import { useRef, useState } from 'react';

import { NO_EDITS } from './formEdits';
import type { FormEdits } from './formEdits';

export interface EditsState {
  /** As drawn. */
  edits: FormEdits;
  change: (update: (old: FormEdits) => FormEdits) => void;
  /** With changes made since the page was drawn, so a value can be set and saved in one go. */
  getNewest: () => FormEdits;
}

export function useEdits(): EditsState {
  const [edits, setEdits] = useState(NO_EDITS);
  const newest = useRef(edits);
  return {
    edits,
    change: (update) => {
      newest.current = update(newest.current);
      setEdits(newest.current);
    },
    getNewest: () => newest.current,
  };
}
