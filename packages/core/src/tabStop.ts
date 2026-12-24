import { useState } from 'react';

export interface TabStopProps {
  tabIndex: 0 | -1;
  onFocus: () => void;
}

/**
 * One tab stop for a group of controls: the one that had the focus last, otherwise the first.
 *
 * @param keys - Every control that can have the focus, in order.
 * @returns The props of the control with a key.
 */
export function useTabStop(keys: string[]): (key: string) => TabStopProps {
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const tabStop = activeKey !== null && keys.includes(activeKey) ? activeKey : keys[0];
  return (key) => ({
    tabIndex: key === tabStop ? 0 : -1,
    onFocus: () => setActiveKey(key),
  });
}

/** Moves the focus a number of controls on. It stops at either end, or goes round. */
export function stepFocus(controls: HTMLElement[], step: number, isCircular = false): void {
  const { length } = controls;
  const index = controls.findIndex((control) => control === document.activeElement) + step;
  controls[isCircular ? (index + length) % length : limit(index, length)]?.focus();
}

const limit = (index: number, length: number) => Math.max(0, Math.min(index, length - 1));
