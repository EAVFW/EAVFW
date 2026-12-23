import type { Command } from '../kit';
import type { CommandTexts, Texts } from '../texts';
import type { EntityModel } from './EntityModel';

/** Commands the core supplies itself. The manifest can hide or disable them by key. */
export type StandardCommand = Command & { key: 'new' | 'save' | 'delete' };

interface CommandSettings {
  visible?: unknown;
  disabled?: unknown;
}

/** @param ribbon - `ribbon` of the view or form in the manifest. */
export function buildCommands(standard: StandardCommand[], ribbon: unknown): Command[] {
  const settings = (ribbon ?? {}) as Record<string, CommandSettings | undefined>;
  return standard
    .filter((command) => settings[command.key]?.visible !== false)
    .map((command) => ({
      ...command,
      isDisabled: command.isDisabled || settings[command.key]?.disabled === true,
    }));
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

/** Words for the standard commands in the manifest's `localization` win over the built-in ones. */
export function withManifestWords(texts: Texts, { manifest, locale }: EntityModel): Texts {
  const word = (key: string): string | undefined => {
    const entry = manifest.localization?.[key];
    const value = (entry?.locale?.[locale] ?? entry)?.value;
    return value === undefined ? undefined : capitalize(value);
  };
  const { commands } = texts;
  const create = word('new');
  return {
    ...texts,
    commands: {
      ...commands,
      create: create ?? commands.create,
      createOf: create ? (entity) => `${create} ${entity}` : commands.createOf,
      save: word('save') ?? commands.save,
      saveAndClose: word('SaveAndClose') ?? commands.saveAndClose,
      delete: word('Delete') ?? commands.delete,
    },
  };
}
