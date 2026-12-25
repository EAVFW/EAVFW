import type { IconDrawing, IconName } from './shared';

export interface Command {
  key: string;
  label: string;
  /** Shown when the mouse is over it, for what the label does not say. */
  title?: string;
  icon: IconName | IconDrawing | null;
  isDisabled: boolean;
  /** Does not run while busy, and says so with `aria-busy`. */
  isBusy: boolean;
  onRun: () => void;
  /** Extra choices. The command itself still runs `onRun` (a split button). */
  more: { label: string; commands: Command[] } | null;
}

/**
 * A toolbar with one tab stop and arrow keys. Commands that do not fit move, from the
 * end, into a menu named `texts.overflow`; none may disappear.
 */
export interface CommandBarProps {
  label: string;
  /** Set apart at the start, icon only. */
  back: Command | null;
  commands: Command[];
  texts: { overflow: string };
}
