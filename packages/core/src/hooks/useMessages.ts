import { useMemo } from 'react';

import { useEav } from '../EavProvider';
import type { MessageProps } from '../kit';
import type { SessionMessage, SessionState } from '../session';
import { useSessionValue } from '../useSession';

export interface MessageOptions {
  /** A message with the same key is replaced. */
  key: string;
  intent: MessageProps['intent'];
  title: string;
  text?: string;
  /** Milliseconds. Makes it a short notice over the page. Leave out to let it stay. */
  timeout?: number;
}

export interface Messages {
  /** Those shown now, for a page that draws them itself. */
  messages: SessionMessage[];
  show: (message: MessageOptions) => void;
  close: (key: string) => void;
}

const messagesOf = (state: SessionState) => state.messages;

/**
 * Tell the user something.
 *
 * @example
 * ```ts
 * const { show } = useMessages();
 * show({ key: 'sent', intent: 'success', title: 'Sent', timeout: 4000 });
 * ```
 */
export function useMessages(): Messages {
  const { session } = useEav();
  const messages = useSessionValue(messagesOf);
  // The same functions from one message to the next, so an effect can use them.
  const actions = useMemo(
    () => ({
      show: ({ text, timeout, ...message }: MessageOptions) =>
        session.showMessage({ ...message, text: text ?? null, timeout: timeout ?? null }),
      close: session.closeMessage,
    }),
    [session],
  );
  return useMemo(() => ({ messages, ...actions }), [messages, actions]);
}
