import { useEffect, useRef, useState } from 'react';

import { useEav } from '../EavProvider';
import { getLinkValues } from '../model/linkValues';
import type { NavigationAttempt } from '../navigation';
import type { PageContent } from '../session';

/** What has to be known of a page before it is left. */
export type PageToLeave = Pick<PageContent, 'entityName' | 'recordId' | 'unsaved'>;

export interface LeaveQuestion {
  /** The user is on the way to another page, and has to choose one of the three. */
  isAsking: boolean;
  isSaving: boolean;
  stay: () => void;
  /** The changes are lost. */
  leave: () => void;
  /** Goes on when all is saved. After a failure it stays, and the form has the errors. */
  saveAndContinue: () => Promise<void>;
}

/**
 * Holds every way out of a page with unsaved changes until the user has chosen.
 *
 * @param read - The page as it is now. Give the same function every time.
 */
export function useLeaving(read: () => PageToLeave | null, hasUnsaved: boolean): LeaveQuestion {
  const { model, navigation } = useEav();
  const [attempt, setAttempt] = useState<NavigationAttempt | null>(null);
  /** The same, for whoever answers twice before the next render. */
  const open = useRef<NavigationAttempt | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  /** The user has chosen to save and go on. */
  const [goesOn, setGoesOn] = useState(false);

  useEffect(
    () =>
      navigation.guard((next) => {
        // Read now: a page that has just been saved may navigate before the next render.
        if (!read()?.unsaved) return false;
        open.current = next;
        setAttempt(next);
        return true;
      }),
    [navigation, read],
  );

  useEffect(() => {
    if (!hasUnsaved) return undefined;
    const warn = (event: BeforeUnloadEvent) => {
      if (!read()?.unsaved) return;
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [hasUnsaved, read]);

  // The question falls away when everything is saved, also by a save that was already running.
  useEffect(() => {
    if (!attempt || hasUnsaved) return;
    open.current = null;
    setAttempt(null);
    setGoesOn(false);
    if (!goesOn) return;
    // The next page can point at the record that was saved here.
    const { entityName, recordId } = read() ?? {};
    const url =
      entityName && recordId
        ? navigation.withStartValues?.(attempt.url, (next) =>
            getLinkValues(model, next, { entityName, recordId }),
          )
        : undefined;
    if (url && url !== attempt.url) navigation.navigate(url);
    else attempt.proceed();
  }, [attempt, hasUnsaved, goesOn, model, navigation, read]);

  const close = () => {
    open.current = null;
    setAttempt(null);
    setGoesOn(false);
  };
  return {
    isAsking: attempt !== null,
    isSaving,
    stay: () => {
      if (!isSaving) close();
    },
    leave: () => {
      const chosen = open.current;
      close();
      chosen?.proceed();
    },
    saveAndContinue: async () => {
      setGoesOn(true);
      setIsSaving(true);
      const isSaved = await read()?.unsaved?.save();
      setIsSaving(false);
      if (isSaved === false) close();
    },
  };
}
