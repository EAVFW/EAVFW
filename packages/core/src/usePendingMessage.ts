import { useEffect, useState } from 'react';

import { useEav } from './EavProvider';
import type { PendingMessage } from './session';

/** For pages: take over the message the page before left. It goes away with this page. */
export function usePendingMessage(): [PendingMessage | null, () => void] {
  const { session } = useEav();
  const [message, setMessage] = useState(() => session.getState().pendingMessage);
  useEffect(() => {
    if (session.getState().pendingMessage) session.setPendingMessage(null);
  }, [session]);
  return [message, () => setMessage(null)];
}
