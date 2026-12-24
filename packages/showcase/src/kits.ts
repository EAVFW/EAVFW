import type { ComponentType, ReactNode } from 'react';
import { classicPreset, modernPreset } from '@eavfw/core';
import type { Preset } from '@eavfw/core';
import type { UiKit } from '@eavfw/core/kit';

export type Theme = 'light' | 'dark';

export interface LoadedKit {
  kit: UiKit;
  Root: ComponentType<{ theme: Theme; children: ReactNode }>;
}

export interface KitEntry {
  key: string;
  title: string;
  hasDark: boolean;
  /** Habits the whole app is shown with. */
  preset: Preset;
  /** Loaded alone, so no kit brings its styles into another kit's pane. */
  load: () => Promise<LoadedKit>;
}

/** A new kit is one line here and its root in `roots/`. */
export const KITS: KitEntry[] = [
  {
    key: 'fluent',
    title: 'Fluent',
    hasDark: false,
    preset: classicPreset,
    load: () => import('./roots/fluent'),
  },
  {
    key: 'shadcn',
    title: 'shadcn',
    hasDark: true,
    preset: modernPreset,
    load: () => import('./roots/shadcn'),
  },
  {
    key: 'html',
    title: 'Ren HTML',
    hasDark: false,
    preset: modernPreset,
    load: () => import('./roots/html'),
  },
];
