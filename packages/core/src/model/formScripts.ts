import type { Settings } from './types';

/** Names of the app's functions in `scripts` of a form, e.g. those under `preSave`. */
export function readScripts(form: Settings, event: 'preSave' | 'onInit'): string[] {
  const functions = (form.scripts as Settings | undefined)?.[event];
  if (typeof functions === 'string') return [functions];
  return Object.values(functions ?? {}).filter((name) => typeof name === 'string');
}
