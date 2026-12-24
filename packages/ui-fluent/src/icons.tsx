import {
  Add20Regular,
  ArrowLeft20Regular,
  Attach20Regular,
  Board20Filled,
  Board20Regular,
  createFluentIcon,
  Dismiss20Regular,
  Filter20Regular,
  Play20Regular,
  Save20Regular,
  SaveArrowRight20Regular,
} from '@fluentui/react-icons';
import type { FluentIcon } from '@fluentui/react-icons';
import type { IconName, KnownIcon } from '@eavfw/core/kit';

/** A straight bin with its lines, as in `@eavfw/apps`. Fluent 9 only has a tapered one. */
const Bin = createFluentIcon('Bin', '20', [
  'M3 4h13v1H3z',
  'M7 4V3a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v1h-1V3H8v1z',
  'M4 5h1v12h9V5h1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z',
  'M7 7h1v8H7zM9 7h1v8H9zM11 7h1v8h-1z',
]);

/** Marks a column with a filter. Fluent 9 only has a filter of three lines. */
export const Funnel = createFluentIcon('Funnel', '14', [
  'M0 1h14v1.2L9 7.2V13H5V7.2L0 2.2zM1.3 2 6 6.8V12h2V6.8L12.7 2z',
]);

const icons: Record<KnownIcon, FluentIcon> = {
  add: Add20Regular,
  save: Save20Regular,
  saveAndClose: SaveArrowRight20Regular,
  delete: Bin,
  back: ArrowLeft20Regular,
  close: Dismiss20Regular,
  filter: Filter20Regular,
  entity: Board20Regular,
  run: Play20Regular,
  attach: Attach20Regular,
};

export const iconNames = Object.keys(icons) as KnownIcon[];

const isKnown = (name: IconName): name is KnownIcon => Object.hasOwn(icons, name);

export interface IconProps {
  name: IconName | null;
  /** Only the entity icon has a filled form. */
  filled?: boolean;
}

export function Icon({ name, filled }: IconProps) {
  if (!name || !isKnown(name)) return null;
  const Drawn = filled && name === 'entity' ? Board20Filled : icons[name];
  return <Drawn aria-hidden />;
}
