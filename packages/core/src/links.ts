import type { KeyboardEvent, MouseEvent } from 'react';

import { stepFocus } from './tabStop';

/** Leave ctrl/cmd/middle clicks to the browser, so links open in a new tab. */
export const isPlainClick = (
  event: Pick<MouseEvent, 'button' | 'metaKey' | 'ctrlKey' | 'shiftKey' | 'altKey'>,
): boolean =>
  event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

/** Follow a link inside the app, unless the user asked for a new tab. */
export const followLink = (go: () => void) => (event: MouseEvent) => {
  if (!isPlainClick(event)) return;
  event.preventDefault();
  go();
};

/** Up and Down move between the links in an element, round and round. Tab does as always. */
export function moveBetweenLinks(event: KeyboardEvent<HTMLElement>): void {
  const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
  if (!step || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  // Otherwise the element scrolls as well.
  event.preventDefault();
  stepFocus([...event.currentTarget.querySelectorAll('a')], step, true);
}
