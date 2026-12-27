import type { CommandScopeState, StandardCommand } from '@eavfw/core';

/** The commands of a page: its own, those of the manifest and those the app has registered. */
export function Toolbar({ commands }: Pick<CommandScopeState, 'commands'>) {
  return (
    <div role="toolbar">
      {commands.map(({ key, label, isDisabled, isBusy, onRun }) => (
        <button type="button" key={key} disabled={isDisabled || isBusy} onClick={() => onRun?.()}>
          {label}
        </button>
      ))}
    </div>
  );
}

/** With these keys the manifest can hide a command from a role, or move it. */
export const makeCommand = (
  key: StandardCommand['key'],
  label: string,
  onRun: () => void,
  isDisabled = false,
): StandardCommand => ({
  key,
  label,
  onRun,
  isDisabled,
  icon: null,
  isBusy: false,
  more: null,
});
