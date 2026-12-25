import { useCallback } from 'react';

import { useEav } from '../EavProvider';

/**
 * Runs work with the progress bar on. Gives what the work gives, and lets its errors through.
 *
 * @example
 * ```ts
 * const run = useTask();
 * const answer = await run(() => fetch('/api/report'));
 * ```
 */
export function useTask(): <T>(work: () => Promise<T>) => Promise<T> {
  const { session } = useEav();
  return useCallback(
    async <T>(work: () => Promise<T>): Promise<T> => {
      const stop = session.startTask();
      try {
        return await work();
      } finally {
        stop();
      }
    },
    [session],
  );
}
