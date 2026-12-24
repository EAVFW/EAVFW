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
import { useIcon } from '@eavfw/core/kit';
import type { IconDrawing, IconName, KnownIcon } from '@eavfw/core/kit';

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

export interface IconProps {
  name: IconName | IconDrawing | null;
  className?: string;
}

/** Decoration beside a text or inside a named button. */
export function Icon({ name, className }: IconProps) {
  const Drawing = useIcon(name, ICONS);
  return Drawing && <Drawing aria-hidden className={cn('h-4 w-4 shrink-0', className)} />;
}
