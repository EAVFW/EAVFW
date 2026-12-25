import { useEffect, useRef } from 'react';

/** For asking a server again after a while. */
export const wait = (milliseconds: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

/**
 * Runs once when the time is up, unless the component has gone.
 *
 * @param milliseconds - Null for never.
 */
export function useAfter(milliseconds: number | null, callback: () => void): void {
  const newest = useRef(callback);
  useEffect(() => {
    newest.current = callback;
  });
  useEffect(() => {
    if (milliseconds === null) return undefined;
    const timer = setTimeout(() => newest.current(), milliseconds);
    return () => clearTimeout(timer);
  }, [milliseconds]);
}
