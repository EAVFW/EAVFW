import { useMemo } from 'react';

import { useEav } from '../EavProvider';
import { describeAnswer, describeFailure } from './failures';

/** An error from `useJsonFetcher` with a message the user can read. The original is its `cause`. */
export function useReadableError(error: unknown): Error | undefined {
  const { model, texts } = useEav();
  return useMemo(() => {
    if (!error) return undefined;
    const { status, info } = Object(error) as { status?: number; info?: unknown };
    const message = status
      ? describeAnswer(model, status, info)
      : describeFailure(texts.failures, error);
    return new Error(message, { cause: error });
  }, [error, model, texts]);
}
