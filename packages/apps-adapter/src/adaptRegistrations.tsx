import { Controls, RibbonButtons, Views } from '@eavfw/apps';
import type { Extensions } from '@eavfw/core';

import { adaptCell, adaptControl, adaptPanel } from './adaptControl';
import { adaptView } from './adaptView';
import { OldCommand } from './OldCommand';

const mapValues = <From, To>(
  all: Record<string, From>,
  map: (value: From) => To,
): Record<string, To> =>
  Object.fromEntries(Object.entries(all).map(([name, value]) => [name, map(value)]));

/**
 * What the app has registered with `RegisterControl`, `RegistereView` and `RegistereRibbonButton`, for
 * pages drawn by core. Call it after the files that register have run. The old map of controls is one for all
 * places, so each is given as a control, a cell and a panel.
 *
 * @example
 * ```tsx
 * // A name in `ours` replaces the old one, so an app can move one at a time.
 * const extensions = mergeExtensions(adaptRegistrations(), ours);
 * <EavProvider extensions={extensions} ... />
 * ```
 */
export const adaptRegistrations = (): Extensions => ({
  controls: mapValues(Controls, adaptControl),
  cells: mapValues(Controls, adaptCell),
  panels: mapValues(Controls, adaptPanel),
  views: mapValues(Views, adaptView),
  commands: mapValues(RibbonButtons, () => OldCommand),
});
