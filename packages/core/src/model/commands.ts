import { resolveFlag } from '../expressions';
import type { ExpressionScope } from '../expressions';
import type { Command } from '../kit';
import type { CommandTexts, Texts } from '../texts';
import { entriesOf } from './EntityModel';
import type { EntityModel } from './EntityModel';
import { isAllowed } from './roles';
import type { RoleRule } from './roles';
import type { Settings } from './types';

/** Commands the core supplies itself. The manifest can hide or disable them by key. */
export type StandardCommand = Command & { key: 'new' | 'save' | 'delete' };

/**
 * The entries of a ribbon the user may see, in the order of the manifest. An entry is hidden by
 * `visible` and by `roles`.
 */
export const getShownEntries = (
  ribbon: unknown,
  scope: ExpressionScope,
): Array<[string, Settings]> =>
  entriesOf(ribbon).filter(
    ([, { visible, roles }]) =>
      isAllowed(roles as RoleRule | undefined, scope.user) && resolveFlag(visible, scope, true),
  );

/** The commands of a form with those of the tab that is open. For the same name the tab decides. */
export const joinRibbons = (form: unknown, tab: unknown): unknown =>
  tab ? { ...(form as object | undefined), ...(tab as object) } : form;

/** Whether the entry with this name is `disabled`. */
export const isTurnedOff = (ribbon: unknown, name: string, scope: ExpressionScope): boolean =>
  resolveFlag(Object.fromEntries(entriesOf(ribbon))[name]?.disabled, scope, false);

/** @param ribbon - `ribbon` of the view or form in the manifest. */
export function buildCommands(
  standard: StandardCommand[],
  ribbon: unknown,
  scope: ExpressionScope,
): Command[] {
  const all = Object.fromEntries(entriesOf(ribbon));
  const shown = Object.fromEntries(getShownEntries(ribbon, scope));
  return standard
    .filter(({ key }) => !all[key] || shown[key])
    .map((command) => (isTurnedOff(ribbon, command.key, scope) ? turnOff(command) : command));
}

/** Also the commands in its menu. */
const turnOff = (command: Command): Command => ({
  ...command,
  isDisabled: true,
  more: command.more && { ...command.more, commands: command.more.commands.map(turnOff) },
});

export interface NamedCommand {
  /** In the ribbon. Null for a command of the page itself. */
  name: string | null;
  command: Command;
}

const STANDARD_ORDER: Record<string, number | undefined> = { new: 0, save: 1, delete: 2 };

/** By `data.order` in the ribbon. Those without one come last, in the order they are given. */
export function sortCommands(commands: NamedCommand[], ribbon: unknown): Command[] {
  const entries = Object.fromEntries(entriesOf(ribbon));
  const getOrder = ({ name }: NamedCommand): number => {
    if (name === null) return Infinity;
    const { order } = (entries[name]?.data ?? {}) as { order?: unknown };
    return typeof order === 'number' ? order : (STANDARD_ORDER[name] ?? Infinity);
  };
  const compare = (a: number, b: number) => (a === b ? 0 : a - b);
  return [...commands]
    .sort((a, b) => compare(getOrder(a), getOrder(b)))
    .map(({ command }) => command);
}

export interface SaveState {
  isDisabled: boolean;
  isBusy: boolean;
  onSave: () => void;
  onSaveAndClose: () => void;
}

export function buildSaveCommand(words: CommandTexts, state: SaveState): StandardCommand {
  const { isDisabled, isBusy } = state;
  return {
    key: 'save',
    label: words.save,
    icon: 'save',
    isDisabled,
    isBusy,
    onRun: state.onSave,
    more: {
      label: words.saveOptions,
      commands: [
        {
          key: 'saveAndClose',
          label: words.saveAndClose,
          icon: 'saveAndClose',
          isDisabled,
          isBusy,
          onRun: state.onSaveAndClose,
          more: null,
        },
      ],
    },
  };
}

const capitalize = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

/**
 * Words in the manifest's `localization` win over the built-in ones. Names of commands start with a
 * capital letter; the rest is written as the manifest has it, as in `@eavfw/apps`.
 */
export function withManifestWords(texts: Texts, { manifest, locale }: EntityModel): Texts {
  const word = (key: string): string | undefined => {
    const entry = manifest.localization?.[key];
    return (entry?.locale?.[locale] ?? entry)?.value;
  };
  const name = (key: string): string | undefined => {
    const text = word(key);
    return text === undefined ? undefined : capitalize(text);
  };
  const { commands, dialog } = texts;
  const create = name('new');
  return {
    ...texts,
    saved: word('entitySaved') ?? texts.saved,
    notSaved: word('entitySavedErr') ?? texts.notSaved,
    commands: {
      ...commands,
      create: create ?? commands.create,
      createOf: create ? (entity) => `${create} ${entity}` : commands.createOf,
      save: name('save') ?? commands.save,
      saveAndClose: name('SaveAndClose') ?? commands.saveAndClose,
      delete: name('Delete') ?? commands.delete,
      to: word('to') ?? commands.to,
      contains: word('contains') ?? commands.contains,
      equals: word('eq') ?? commands.equals,
      isEmpty: word('eq null') ?? commands.isEmpty,
      isNotEmpty: word('ne null') ?? commands.isNotEmpty,
      apply: word('apply') ?? commands.apply,
      clearFilter: word('clear') ?? commands.clearFilter,
    },
    dialog: {
      save: name('save') ?? dialog.save,
      delete: name('Delete') ?? dialog.delete,
      discard: name('close') ?? dialog.discard,
    },
  };
}
