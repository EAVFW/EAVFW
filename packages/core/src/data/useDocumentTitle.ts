import { useEffect } from 'react';

import { useAppInfo } from '../hooks/useAppInfo';
import type { SessionState } from '../session';
import { useSessionValue } from '../useSession';

const pageTitleOf = ({ page }: SessionState) => page?.title;

/** Names the page and the app in the browser's tab, unless the app has given the page a title. */
export function useDocumentTitle(): void {
  const app = useAppInfo().title;
  const page = useSessionValue(pageTitleOf);
  const title = page ? `${page} – ${app}` : app;
  useEffect(() => {
    if (document.title !== '') return undefined;
    document.title = title;
    const written = document.title;
    return () => {
      if (document.title === written) document.title = '';
    };
  }, [title]);
}
