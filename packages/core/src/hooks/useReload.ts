import { useCallback } from 'react';
import { useJsonFetcher } from '@eavfw/manifest';

import { useFetchAgain } from '../data/useFetchAgain';

/**
 * Fetches everything on the page again, e.g. after something has changed on the server. What the
 * user has typed, searched for and selected stays. `useCurrentList` and `useCurrentRecord` have a
 * `reload` for one of them alone.
 *
 * @example
 * ```ts
 * const reload = useReload();
 * useCommand({ key: 'close', label: 'Close all', onRun: () => closeAll().then(reload) });
 * ```
 */
export function useReload(): () => Promise<void> {
  const [baseUrl] = useJsonFetcher();
  const fetchAgain = useFetchAgain();
  return useCallback(() => fetchAgain(`${baseUrl}/entities/`), [baseUrl, fetchAgain]);
}
