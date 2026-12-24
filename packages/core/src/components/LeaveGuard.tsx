import { useEffect, useState } from 'react';

import { useEav } from '../EavProvider';
import type { NavigationAttempt } from '../navigation';
import { useSessionState } from '../useSession';

/** Asks before unsaved changes are lost. Part of the frame, so it is always there once. */
export function LeaveGuard() {
  const { kit, texts, navigation, session } = useEav();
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
    if (goesOn) attempt.proceed();
  }, [attempt, hasUnsaved, goesOn]);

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
    <kit.Dialog
      isOpen={attempt !== null}
      onClose={stay}
      title={texts.leaveTitle}
      size="small"
      isAlert
      footer={
        <kit.Stack direction="row" align="end">
          <kit.Button intent="primary" busy={isSaving} onClick={saveAndContinue}>
            {texts.saveAndContinue}
          </kit.Button>
          <kit.Button disabled={isSaving} onClick={leave}>
            {texts.leave}
          </kit.Button>
          <kit.Button disabled={isSaving} onClick={stay}>
            {texts.stay}
          </kit.Button>
        </kit.Stack>
      }
      texts={{ close: texts.close }}
    >
      {texts.leaveText}
    </kit.Dialog>
  );
}
