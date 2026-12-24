import { useEffect, useState } from 'react';

import { useEav } from '../EavProvider';
import type { NavigationAttempt } from '../navigation';
import { useSessionState } from '../useSession';
import { getLinkValues } from '../model/linkValues';
import { UnsavedDialog } from './UnsavedDialog';

/** Asks before unsaved changes are lost. Part of the frame, so it is always there once. */
export function LeaveGuard() {
  const { model, navigation, session } = useEav();
  const hasUnsaved = useSessionState().page?.unsaved != null;
  const [attempt, setAttempt] = useState<NavigationAttempt | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  /** The user has chosen to save and go on. */
  const [goesOn, setGoesOn] = useState(false);

  useEffect(
    () =>
      navigation.guard((next) => {
        // Read now: a page that has just been saved may navigate before the frame renders.
        if (!session.getState().page?.unsaved) return false;
        setAttempt(next);
        return true;
      }),
    [navigation, session],
  );

  useEffect(() => {
    if (!hasUnsaved) return undefined;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [hasUnsaved]);

  // The question falls away when everything is saved, also by a save that was already running.
  useEffect(() => {
    if (!attempt || hasUnsaved) return;
    setAttempt(null);
    setGoesOn(false);
    if (!goesOn) return;
    // The next page can point at the record that was saved here.
    const { entityName, recordId } = session.getState().page ?? {};
    const url =
      entityName && recordId
        ? navigation.withStartValues?.(attempt.url, (next) =>
            getLinkValues(model, next, { entityName, recordId }),
          )
        : undefined;
    if (url && url !== attempt.url) navigation.navigate(url);
    else attempt.proceed();
  }, [attempt, hasUnsaved, goesOn, model, navigation, session]);

  const close = () => {
    setAttempt(null);
    setGoesOn(false);
  };
  const stay = () => {
    if (!isSaving) close();
  };
  const leave = () => {
    close();
    attempt?.proceed();
  };
  const saveAndContinue = async () => {
    setGoesOn(true);
    setIsSaving(true);
    const isSaved = await session.getState().page?.unsaved?.save();
    setIsSaving(false);
    // After a failure the page shows what is wrong.
    if (isSaved === false) close();
  };
  return (
    <UnsavedDialog
      isOpen={attempt !== null}
      isSaving={isSaving}
      onSave={() => void saveAndContinue()}
      onLeave={leave}
      onStay={stay}
    />
  );
}
