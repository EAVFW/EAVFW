import { useCallback, useEffect, useRef } from 'react';

import type { RecordFormState } from './useRecordForm';
import { useLeaving } from './useLeaving';
import type { LeaveQuestion, PageToLeave } from './useLeaving';

export interface UnsavedChanges extends LeaveQuestion {
  /** The changes no longer matter, e.g. as the record has been deleted. Nothing is asked then. */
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
  form: Pick<RecordFormState, 'entity' | 'recordId' | 'isDirty' | 'save'>,
): UnsavedChanges {
  const { entity, recordId, isDirty, save } = form;
  const page = useRef<PageToLeave | null>(null);
  const isDiscarded = useRef(false);
  useEffect(() => {
    if (!isDirty) isDiscarded.current = false;
    const isUnsaved = isDirty && !isDiscarded.current;
    page.current = {
      entityName: entity.logicalName,
      recordId,
      unsaved: isUnsaved ? { save: async () => (await save()).ok } : null,
    };
  });
  const read = useCallback(() => page.current, []);
  const question = useLeaving(read, isDirty);
  return {
    ...question,
    discard: () => {
      isDiscarded.current = true;
      if (page.current) page.current = { ...page.current, unsaved: null };
    },
  };
}
