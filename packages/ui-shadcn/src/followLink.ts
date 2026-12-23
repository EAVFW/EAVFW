import type { MouseEvent } from 'react';
import { isPlainClick } from '@eavfw/core/kit';

/** Follow a link inside the app, unless the user asked for a new tab. */
export const followLink = (go: () => void) => (event: MouseEvent) => {
  if (!isPlainClick(event)) return;
  event.preventDefault();
  go();
};
