import { useEffect, useRef, useState } from 'react';

import type { SaveResult } from './saveRecord';

/**
 * One save at a time: whoever asks while one is running gets the answer of that one. The answer comes
 * when the page has been drawn with it, so a command can change something and save again.
 */
export function useLatestSave(send: () => Promise<SaveResult>): () => Promise<SaveResult> {
  const latest = useRef(send);
  useEffect(() => {
    latest.current = send;
  });
  const waitUntilDrawn = useWaitUntilDrawn();
  const running = useRef<Promise<SaveResult> | null>(null);
  const run = async () => {
    try {
      const result = await latest.current();
      await waitUntilDrawn();
      return result;
    } finally {
      running.current = null;
    }
  };
  return () => {
    running.current ??= run();
    return running.current;
  };
}

/** Gives a function that waits until what has been set so far is on the page, or the page is gone. */
function useWaitUntilDrawn(): () => Promise<void> {
  const [count, setCount] = useState(0);
  const [queue] = useState(() => ({ isOnPage: false, waiting: new Set<() => void>() }));
  useEffect(() => release(queue.waiting), [queue, count]);
  useEffect(() => {
    queue.isOnPage = true;
    return () => {
      queue.isOnPage = false;
      release(queue.waiting);
    };
  }, [queue]);
  return () =>
    new Promise((resolve) => {
      if (!queue.isOnPage) return resolve();
      queue.waiting.add(resolve);
      setCount((old) => old + 1);
    });
}

function release(waiting: Set<() => void>): void {
  for (const goOn of waiting) goOn();
  waiting.clear();
}
