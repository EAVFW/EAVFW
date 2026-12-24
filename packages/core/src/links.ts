import type { MouseEvent } from 'react';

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
