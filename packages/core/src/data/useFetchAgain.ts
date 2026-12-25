import { useCallback } from 'react';
import { useSWRConfig } from 'swr';

import { useEav } from '../EavProvider';

/** Fetches everything on the page again that comes from an address starting so. */
export function useFetchAgain(): (start: string) => Promise<void> {
  const { session } = useEav();
  const { mutate } = useSWRConfig();
  return useCallback(
    (start) =>
      session.waitForNewest(mutate((key) => typeof key === 'string' && key.startsWith(start))),
    [mutate, session],
  );
}
