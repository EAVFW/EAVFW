import type { Command } from '../kit';
import { notBuilt } from '../notBuilt';

/** Commands the core supplies itself. The manifest can hide or disable them by key. */
export type StandardCommand = Command & { key: 'new' | 'save' | 'delete' };

/** @param ribbon - `ribbon` of the view or form in the manifest. */
export type BuildCommands = (standard: StandardCommand[], ribbon: unknown) => Command[];

export const buildCommands: BuildCommands = notBuilt('buildCommands');
