import { entriesOf, localize } from './EntityModel';
import type { Settings } from './types';

type Outcome = 'Succeeded' | 'Failed';

/** One thing to do with the record of the form. */
export interface FormAction {
  name: string;
  type: 'UpdateRecord' | 'SaveForm';
  /** What `UpdateRecord` fills in, by logical name. */
  data: Record<string, unknown>;
  /** How the actions before it must have gone. Empty for those that start. */
  runAfter: Record<string, Outcome[]>;
}

/** A command that is written in the manifest alone. */
export type ManifestCommand =
  | { kind: 'actions'; actions: FormAction[] }
  | { kind: 'workflow'; workflow: string };

/** @returns Null when the entry says nothing to do, or something nobody knows how to. */
export function readManifestCommand({ workflow }: Settings): ManifestCommand | null {
  if (typeof workflow === 'string') return { kind: 'workflow', workflow };
  const actions = entriesOf((workflow as Settings | undefined)?.actions).map(toAction);
  if (actions.length === 0 || !actions.every((action) => action !== null)) return null;
  return { kind: 'actions', actions: actions as FormAction[] };
}

function toAction([name, { type, inputs, runAfter }]: [string, Settings]): FormAction | null {
  if (type !== 'UpdateRecord' && type !== 'SaveForm') return null;
  return {
    name,
    type,
    data: ((inputs as Settings | undefined)?.data ?? {}) as FormAction['data'],
    runAfter: (runAfter ?? {}) as FormAction['runAfter'],
  };
}

/**
 * Does the actions, each after those it waits for.
 *
 * @param run - Gives false when it failed.
 * @returns Whether all went well.
 */
export async function runActions(
  actions: FormAction[],
  run: (action: FormAction) => Promise<boolean>,
): Promise<boolean> {
  const outcomes: Record<string, Outcome | undefined> = {};
  const isReady = ({ name, runAfter }: FormAction) =>
    !outcomes[name] &&
    Object.entries(runAfter).every(([before, wanted]) => {
      const outcome = outcomes[before];
      return outcome !== undefined && wanted.includes(outcome);
    });
  for (let next = actions.find(isReady); next; next = actions.find(isReady)) {
    outcomes[next.name] = (await run(next)) ? 'Succeeded' : 'Failed';
  }
  return !Object.values(outcomes).includes('Failed');
}

export const getIconName = ({ iconProps }: Settings): string | undefined =>
  (iconProps as { iconName?: string } | undefined)?.iconName;

/** The words on the button of a command from the manifest. */
export const getCommandLabel = (name: string, settings: Settings, locale: string): string =>
  localize(settings, 'text', locale) ?? name;
