import { useMemo } from 'react';
import type { IconDrawing } from '@eavfw/core';
import { Icon } from '@fluentui/react';

const SIZE = { fontSize: 16 };

/**
 * An icon of Fluent v8, by its name there. Give it in `extensions.icons` when the manifest uses the
 * name. `initializeIcons` must have been called, as `RootLayout` of `@eavfw/apps` does.
 *
 * @example
 * ```ts
 * const icons = { Calendar: adaptIcon('Calendar') };
 * ```
 */
export function adaptIcon(name: string): IconDrawing {
  return function OldIcon(props) {
    return <Icon iconName={name} style={SIZE} {...props} />;
  };
}

/** The icon of an old button, the same component as long as the name is the same. */
export const useOldIcon = (name: string | undefined): IconDrawing | undefined =>
  useMemo(() => (name ? adaptIcon(name) : undefined), [name]);
