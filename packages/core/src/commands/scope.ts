import { createContext } from 'react';

import type { Command } from '../kit';

/** Where commands under a page end up. */
export interface CommandTarget {
  /** @param name - The entry in the ribbon it belongs to. Null for one the page adds itself. */
  put: (id: string, name: string | null, command: Command) => void;
  remove: (id: string) => void;
}

/** Null where no command bar is near. */
export const CommandTargetContext = createContext<CommandTarget | null>(null);

/** Set around a registered command. */
export const CommandNameContext = createContext<string | null>(null);
