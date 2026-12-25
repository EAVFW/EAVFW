import type { Context } from 'react';

/** What the adapter uses of `@eavfw/forms`. Its sources are not written for strict checks. */

type Values = Record<string, unknown>;

export interface EAVFormContextState {
  formValues: Values;
  fieldMetadata: Record<string, unknown>;
  errors: object;
  isErrorsUpdated: boolean;
}

interface OnChangeContext {
  skipValidation?: boolean;
  onCommit?: () => void;
  autoSave?: boolean;
}

/** What `useEAVForm` gives beside the collected value. */
export interface CollectedActions {
  runValidation: (onComplete?: () => void) => void;
  updateState: (change: (state: EAVFormContextState, context: object) => void) => void;
  onChange: (change: (values: Values, context: OnChangeContext) => void) => void;
  addVisited: (id: string) => void;
}

interface EAVFormContextActions extends CollectedActions {
  useCollector: <Collected>(
    collect: (state: EAVFormContextState) => Collected,
  ) => [Collected, CollectedActions, string];
}

export const EAVFormContext: Context<{
  purpose: string;
  actions: EAVFormContextActions;
  state: EAVFormContextState;
  etag: string;
}>;
export function useEAVForm<Collected>(
  collect: (state: EAVFormContextState) => Collected,
): [Collected, CollectedActions, string];
