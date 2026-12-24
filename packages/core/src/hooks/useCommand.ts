import { useContext, useEffect, useId, useRef } from 'react';

import { CommandNameContext, CommandTargetContext } from '../commands/scope';
import type { IconDrawing, IconName } from '../kit';

export interface CommandOptions {
  /** Unique in the command bar. */
  key: string;
  label: string;
  /** Shown when the mouse is over it, for what the label does not say. */
  title?: string;
  /** A name the kit or `extensions.icons` has, or a component made outside the one that calls. */
  icon?: IconName | IconDrawing | null;
  isDisabled?: boolean;
  isBusy?: boolean;
  onRun: () => void;
}

/**
 * Shows a command in the nearest command bar as long as the component is there. The newest `onRun`
 * is the one that runs, and the object may be made anew in every render.
 *
 * @example
 * ```tsx
 * function ApproveCommand() {
 *   const record = useCurrentRecord();
 *   const [isOpen, setIsOpen] = useState(false);
 *   useCommand({ key: 'approve', label: 'Approve', onRun: () => setIsOpen(true) });
 *   return isOpen ? <ApproveDialog record={record} onClose={() => setIsOpen(false)} /> : null;
 * }
 * ```
 */
export function useCommand(command: CommandOptions): void {
  const { key, label, title, icon = null, isDisabled = false, isBusy = false, onRun } = command;
  const target = useContext(CommandTargetContext);
  const name = useContext(CommandNameContext);
  const id = useId();
  const newest = useRef(onRun);
  useEffect(() => {
    newest.current = onRun;
  });
  if (!target) {
    throw new Error(
      `The command "${key}" has no command bar to be in. Register the component in ` +
        '`extensions.commands`, or draw it inside a page, a form or <CommandScope>.',
    );
  }
  useEffect(() => {
    const run = () => newest.current();
    target.put(id, name, { key, label, title, icon, isDisabled, isBusy, onRun: run, more: null });
  }, [target, id, name, key, label, title, icon, isDisabled, isBusy]);
  // Apart from the above, so a command that changes keeps its place.
  useEffect(() => () => target.remove(id), [target, id]);
}
