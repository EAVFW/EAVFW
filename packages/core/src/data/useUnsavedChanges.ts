import { useCallback, useEffect, useRef, useState } from 'react';

import type { RecordFormState } from './useRecordForm';
import { useLeaving } from './useLeaving';
import type { LeaveQuestion, PageToLeave } from './useLeaving';
import type { Values } from './values';

export interface UnsavedChanges extends LeaveQuestion {
  /**
   * The changes no longer matter, e.g. as the record has been deleted. Nothing is asked until there
   * are others.
   */
  discard: () => void;
}

/**
 * Whether to ask before changes in a form are lost, by a link, by Back or by closing the browser.
 * Draw the question while `isAsking`, with the three answers. Use it once on a page, and not under
 * `<AppFrame>` or `<PageServices>`: they ask for themselves, about what `usePageContent` tells them.
 *
 * @example
 * ```tsx
 * const form = useRecordForm({ entityName: 'task', recordId });
 * const unsaved = useUnsavedChanges(form);
 * return unsaved.isAsking && <button onClick={unsaved.leave}>Leave without saving</button>;
 * ```
 */
export function useUnsavedChanges(
  form: Pick<RecordFormState, 'entity' | 'recordId' | 'changes' | 'save'>,
): UnsavedChanges {
  const { entity, recordId, changes, save } = form;
  const page = useRef<PageToLeave | null>(null);
  const [discarded, setDiscarded] = useState<Values | null>(null);
  const isUnsaved = changes !== discarded && Object.keys(changes).length > 0;
  useEffect(() => {
    page.current = {
      entityName: entity.logicalName,
      recordId,
      unsaved: isUnsaved ? { save: async () => (await save()).ok } : null,
    };
  });
  const read = useCallback(() => page.current, []);
  const question = useLeaving(read, isUnsaved);
  return {
    ...question,
    discard: () => {
      setDiscarded(changes);
      // Read before the next render by whoever navigates at once.
      if (page.current) page.current = { ...page.current, unsaved: null };
    },
  };
}
