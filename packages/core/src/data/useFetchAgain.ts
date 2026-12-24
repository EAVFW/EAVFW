import { useCallback } from 'react';
import { useSWRConfig } from 'swr';

/** Fetches everything on the page again that comes from an address starting so. */
export function useFetchAgain(): (start: string) => Promise<void> {
  const { mutate } = useSWRConfig();
  return useCallback(
    async (start) => void (await mutate((key) => typeof key === 'string' && key.startsWith(start))),
    [mutate],
  );
}
