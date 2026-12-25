import { createContext, useContext, useEffect } from 'react';

import type { IconDrawing, IconName } from './kit';

/** What the app has given in `extensions.icons`. Null outside `EavProvider`. */
export const IconsContext = createContext<Record<string, IconDrawing> | null>(null);

/**
 * How a kit finds what to draw: the app's own icon first, then the kit's. For a name nobody knows it
 * is null, and the console says so while the app is being developed.
 *
 * @param icons - Those of the kit, by name.
 */
export function useIcon<Drawing>(
  icon: IconName | IconDrawing | null,
  icons: Record<string, Drawing>,
): Drawing | IconDrawing | null {
  const own = useContext(IconsContext);
  const name = typeof icon === 'string' ? icon : null;
  const find = <T>(all: Record<string, T> | null) =>
    all && name !== null && Object.hasOwn(all, name) ? all[name] : null;
  const found = name === null ? (icon as IconDrawing | null) : (find(own) ?? find(icons));
  const isUnknown = !found && !!name;
  useEffect(() => {
    if (!isUnknown || process.env.NODE_ENV === 'production') return;
    // eslint-disable-next-line no-console -- for whoever is building the app
    console.warn(`No icon is named "${name}". Add it to \`extensions.icons\`.`);
  }, [isUnknown, name]);
  return found;
}
