import {
  ArrowLeft,
  ArrowRightFromLine,
  Funnel,
  LayoutList,
  Paperclip,
  Play,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { IconName, KnownIcon } from '@eavfw/core/kit';

import { cn } from './cn';

const ICONS: Record<KnownIcon, LucideIcon> = {
  add: Plus,
  save: Save,
  saveAndClose: ArrowRightFromLine,
  delete: Trash2,
  back: ArrowLeft,
  close: X,
  filter: Funnel,
  entity: LayoutList,
  run: Play,
  attach: Paperclip,
};

export const iconNames = Object.keys(ICONS) as KnownIcon[];

const isKnown = (name: IconName | null): name is KnownIcon =>
  name !== null && Object.hasOwn(ICONS, name);

/** Decoration beside a text or inside a named button. Nothing for a name the kit does not know. */
export function Icon({ name, className }: { name: IconName | null; className?: string }) {
  if (!isKnown(name)) return null;
  const Drawing = ICONS[name];
  return <Drawing aria-hidden className={cn('h-4 w-4 shrink-0', className)} />;
}
