import { useCallback } from 'react';

import { useLeaving } from '../data/useLeaving';
import { useEav } from '../EavProvider';
import { useSessionState } from '../useSession';
import { UnsavedDialog } from './UnsavedDialog';

/** Asks before unsaved changes are lost. Part of the frame, so it is always there once. */
export function LeaveGuard() {
  const { session } = useEav();
  const read = useCallback(() => session.getState().page, [session]);
  const question = useLeaving(read, useSessionState().page?.unsaved != null);
  return (
    <UnsavedDialog
      isOpen={question.isAsking}
      isSaving={question.isSaving}
      onSave={() => void question.saveAndContinue()}
      onLeave={question.leave}
      onStay={question.stay}
    />
  );
}
