import type { CSSProperties } from 'react';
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
