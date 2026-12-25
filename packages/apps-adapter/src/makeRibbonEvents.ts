import type { ContextType } from 'react';
import type { RibbonContext } from '@eavfw/apps';

/** What `useRibbon` gives. */
export type OldRibbon = ContextType<typeof RibbonContext>;

/** What old code gives `registerButton`. */
export type OldButton = OldRibbon['buttons'][number];

type RibbonEventHandler = (...values: unknown[]) => void;

/** The `events` of `useRibbon`. */
export function makeRibbonEvents(): OldRibbon['events'] {
  const handlers = new Map<string, Set<RibbonEventHandler>>();
  return {
    on: (name, handler) => {
      handlers.set(name, (handlers.get(name) ?? new Set()).add(handler));
    },
    off: (name, handler) => {
      handlers.get(name)?.delete(handler);
    },
    emit: (name, ...values) => {
      for (const handler of [...(handlers.get(name) ?? [])]) handler(...values);
    },
  };
}
