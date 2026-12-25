import { useCallback } from 'react';

import { useEav } from '../EavProvider';
import type { OpenQuestion, SessionState } from '../session';
import { useSessionValue } from '../useSession';

export interface ConfirmOptions {
  title: string;
  text: string;
  /** Leave out for "Yes". */
  confirmLabel?: string;
}

/**
 * Asks, and goes on when the user has answered.
 *
 * @example
 * ```ts
 * const confirm = useConfirm();
 * if (await confirm({ title: 'Send it?', text: 'It cannot be called back.' })) send();
 * ```
 */
export function useConfirm(): (question: ConfirmOptions) => Promise<boolean> {
  const { session, texts } = useEav();
  return useCallback(
    ({ confirmLabel = texts.yes, ...question }) => session.ask({ confirmLabel, ...question }),
    [session, texts],
  );
}

const questionOf = (state: SessionState) => state.question;

/** The question waiting for an answer, for a page without core's `AppFrame`. */
export const useOpenQuestion = (): OpenQuestion | null => useSessionValue(questionOf);
