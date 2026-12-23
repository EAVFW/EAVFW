import type { CSSProperties, MouseEvent } from 'react';
import { isPlainClick } from '@eavfw/core/kit';
import type { IconName } from '@eavfw/core/kit';

/** Read aloud but not drawn. */
export const hiddenStyle: CSSProperties = {
  position: 'absolute',
  width: 1,
  height: 1,
  overflow: 'hidden',
  clipPath: 'inset(50%)',
  whiteSpace: 'nowrap',
};

/** There are no pictures here, only a place where one would be. */
export function Icon({ name }: { name: IconName | null }) {
  return name && <span data-icon={name} aria-hidden />;
}

/** Follow a link inside the app, unless the user asked for a new tab. */
export const followLink = (go: () => void) => (event: MouseEvent) => {
  if (!isPlainClick(event)) return;
  event.preventDefault();
  go();
};
