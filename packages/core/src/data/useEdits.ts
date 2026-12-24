import { useRef, useState } from 'react';

import { dropSaved, NO_EDITS, undoEdits } from './formEdits';
import type { FormEdits } from './formEdits';
import type { Values } from './values';

export interface EditsState {
  /** As drawn. */
  edits: FormEdits;
  change: (update: (old: FormEdits) => FormEdits) => void;
  /** With changes made since the page was drawn, so a value can be set and saved in one go. */
  getNewest: () => FormEdits;
  /** Leaves what was changed after it was sent. See `dropSaved`. */
  forgetSaved: (sent: FormEdits, before: Values, isRows: (name: string) => boolean) => void;
  /**
   * Makes a change that the user may take back.
   *
   * @returns Takes it back. False when that is too late: it has been saved, or changed again.
   */
  changeForNow: (makeChange: () => void) => () => boolean;
}

export function useEdits(): EditsState {
  const [edits, setEdits] = useState(NO_EDITS);
  const newest = useRef(edits);
  const lastSaved = useRef<FormEdits | null>(null);
  const change: EditsState['change'] = (update) => {
    newest.current = update(newest.current);
    setEdits(newest.current);
  };
  return {
    edits,
    change,
    getNewest: () => newest.current,
    forgetSaved: (sent, before, isRows) => {
      lastSaved.current = sent;
      change((now) => dropSaved(now, sent, before, isRows));
    },
    changeForNow: (makeChange) => {
      const before = newest.current;
      const savedBefore = lastSaved.current;
      makeChange();
      const after = newest.current;
      return () => {
        const saved = lastSaved.current === savedBefore ? null : lastSaved.current;
        const undone = undoEdits(newest.current, { before, after, saved });
        if (undone) change(() => undone);
        return undone !== null;
      };
    },
  };
}
