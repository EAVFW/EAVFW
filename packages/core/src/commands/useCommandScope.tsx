import { Suspense, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

import { NO_VALUES } from '../data/objects';
import type { Values } from '../data/values';
import { useEav } from '../EavProvider';
import { useExpressionScope } from '../hooks/useExpressionScope';
import type { Command } from '../kit';
import { buildCommands, getShownEntries, isTurnedOff, sortCommands } from '../model/commands';
import type { NamedCommand, StandardCommand } from '../model/commands';
import { ManifestCommand } from './ManifestCommand';
import { CommandNameContext, CommandTargetContext } from './scope';
import type { CommandTarget } from './scope';

interface PlacedCommand extends NamedCommand {
  id: string;
}

export interface CommandScopeState {
  /**
   * For the command bar: by `data.order` in the ribbon. Without it the standard ones come first, then
   * the ribbon's, then those the page adds.
   */
  commands: Command[];
  target: CommandTarget;
  /** Names in the ribbon the user may see. */
  names: string[];
  ribbon: unknown;
}

export interface CommandScopeOptions {
  standard: StandardCommand[];
  /** `ribbon` of the form or view in the manifest. */
  ribbon: unknown;
  /** Of the form. Give the same object until something changes. */
  values?: Values;
}

/**
 * All commands of a page, a dialog or a list in one place. Draw `commands`, and put
 * `<CommandScope scope={...}>` around the content; what the app registered lives in there.
 *
 * @example
 * ```tsx
 * const scope = useCommandScope({ standard: [create], ribbon: view.ribbon });
 * return <CommandScope scope={scope}><MyToolbar items={scope.commands} /></CommandScope>;
 * ```
 */
export function useCommandScope(options: CommandScopeOptions): CommandScopeState {
  const { standard, ribbon, values = NO_VALUES } = options;
  const scope = useExpressionScope(values);
  const [placed, setPlaced] = useState<PlacedCommand[]>([]);
  const target = useMemo<CommandTarget>(
    () => ({
      put: (id, name, command) =>
        setPlaced((old) =>
          old.some((entry) => entry.id === id)
            ? old.map((entry) => (entry.id === id ? { id, name, command } : entry))
            : [...old, { id, name, command }],
        ),
      remove: (id) => setPlaced((old) => old.filter((entry) => entry.id !== id)),
    }),
    [],
  );
  const names = getShownEntries(ribbon, scope).map(([name]) => name);
  const place = ({ name }: PlacedCommand) => (name === null ? names.length : names.indexOf(name));
  const added = [...placed]
    .sort((a, b) => place(a) - place(b))
    .map(({ name, command }) => {
      const isDisabled = command.isDisabled || (name !== null && isTurnedOff(ribbon, name, scope));
      return { name, command: { ...command, isDisabled } };
    });
  const own = buildCommands(standard, ribbon, scope).map((command) => ({
    name: command.key,
    command,
  }));
  return { commands: sortCommands([...own, ...added], ribbon), target, names, ribbon };
}

export interface CommandScopeProps {
  scope: CommandScopeState;
  children: ReactNode;
}

/** Around the content of a page: runs what the ribbon names, from the app or the manifest alone. */
export function CommandScope({ scope, children }: CommandScopeProps) {
  const { extensions } = useEav();
  const settings = (scope.ribbon ?? {}) as Record<string, Record<string, unknown> | null>;
  return (
    <CommandTargetContext.Provider value={scope.target}>
      {scope.names.map((name) => {
        const Registration = extensions.commands?.[name] ?? ManifestCommand;
        return (
          <CommandNameContext.Provider key={name} value={name}>
            <Suspense fallback={null}>
              <Registration name={name} settings={settings[name] ?? {}} />
            </Suspense>
          </CommandNameContext.Provider>
        );
      })}
      {children}
    </CommandTargetContext.Provider>
  );
}
