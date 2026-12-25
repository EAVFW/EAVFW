import { clsx } from 'clsx';
import type { ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export const cn = (...inputs: ClassValue[]): string => twMerge(clsx(inputs));

export const focusRing =
  'outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background';

/** For parts whose container would cut off a ring on the outside. */
export const insetFocusRing =
  'outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring';

export const control = cn(
  'block h-9 w-full rounded-md border border-input bg-card px-3 text-sm text-foreground',
  'placeholder:text-muted-foreground read-only:bg-muted disabled:bg-muted disabled:opacity-100',
  'aria-[invalid=true]:border-destructive',
  focusRing,
);
