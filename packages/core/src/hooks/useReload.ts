import { useCallback } from 'react';
import { useSWRConfig } from 'swr';
import { useJsonFetcher } from '@eavfw/manifest';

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
  const { mutate } = useSWRConfig();
  return useCallback(async () => {
    const records = `${baseUrl}/entities/`;
    await mutate((key) => typeof key === 'string' && key.startsWith(records));
  }, [baseUrl, mutate]);
}
