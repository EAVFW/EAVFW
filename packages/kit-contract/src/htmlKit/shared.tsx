import type { CSSProperties } from 'react';
import { useIcon } from '@eavfw/core/kit';
import type { IconDrawing, IconName, KnownIcon } from '@eavfw/core/kit';

/** Read aloud but not drawn. */
export const hiddenStyle: CSSProperties = {
  position: 'absolute',
  width: 1,
  height: 1,
  overflow: 'hidden',
  clipPath: 'inset(50%)',
  whiteSpace: 'nowrap',
};

export const iconNames: KnownIcon[] = [
  'add',
  'save',
  'saveAndClose',
  'delete',
  'back',
  'close',
  'filter',
  'entity',
  'run',
  'attach',
];

/** There are no pictures here, only a place where one would be. */
const places = Object.fromEntries(
  iconNames.map((name): [string, IconDrawing] => [
    name,
    (props) => <span data-icon={name} {...props} />,
  ]),
);

export function Icon({ name }: { name: IconName | IconDrawing | null }) {
  const Drawing = useIcon(name, places);
  return Drawing && <Drawing aria-hidden />;
}
