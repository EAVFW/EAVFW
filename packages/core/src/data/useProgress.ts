import { useEffect, useRef, useState } from 'react';

const MINIMUM = 500;

/** True while busy, and long enough to be seen. A short pause between two tasks does not show. */
export function useProgress(isBusy: boolean): boolean {
  const [isShown, setIsShown] = useState(false);
  const shownAt = useRef(0);
  useEffect(() => {
    if (isBusy && !isShown) {
      shownAt.current = Date.now();
      setIsShown(true);
    }
    if (isBusy || !isShown) return undefined;
    const rest = Math.max(0, shownAt.current + MINIMUM - Date.now());
    const timer = setTimeout(() => setIsShown(false), rest);
    return () => clearTimeout(timer);
  }, [isBusy, isShown]);
  return isShown;
}
