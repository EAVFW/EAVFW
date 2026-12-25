import { useEffect, useSyncExternalStore } from 'react';

import { useEav } from './EavProvider';
import type { PageContent, SessionState } from './session';

/** For the frame only. In a page that also calls `usePageContent` it never stops rendering. */
export function useSessionState(): SessionState {
  const { session } = useEav();
  return useSyncExternalStore(session.subscribe, session.getState, session.getState);
}

/**
 * One part of the session. Renders again only when that part changes.
 *
 * @param select - Must give the same object as long as nothing has changed.
 */
export function useSessionValue<T>(select: (state: SessionState) => T): T {
  const { session } = useEav();
  const read = () => select(session.getState());
  return useSyncExternalStore(session.subscribe, read, read);
}

/** For pages: hand this render's commands, header and state to the frame. */
export function usePageContent(page: PageContent): void {
  const { session } = useEav();
  useEffect(() => session.showPage(page), [session, page]);
}
