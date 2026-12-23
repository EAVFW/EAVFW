import {
  Add20Regular,
  ArrowLeft20Regular,
  Board20Filled,
  Board20Regular,
  Delete20Regular,
  Dismiss20Regular,
  Filter20Regular,
  Save20Regular,
  SaveArrowRight20Regular,
} from '@fluentui/react-icons';
import type { FluentIcon } from '@fluentui/react-icons';
import type { IconName, KnownIcon } from '@eavfw/core/kit';

const icons: Record<KnownIcon, FluentIcon> = {
  add: Add20Regular,
  save: Save20Regular,
  saveAndClose: SaveArrowRight20Regular,
  delete: Delete20Regular,
  back: ArrowLeft20Regular,
  close: Dismiss20Regular,
  filter: Filter20Regular,
  entity: Board20Regular,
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
