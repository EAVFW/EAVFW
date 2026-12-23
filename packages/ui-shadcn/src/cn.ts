import { clsx } from 'clsx';
import type { ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export const cn = (...inputs: ClassValue[]): string => twMerge(clsx(inputs));

export const focusRing =
  'outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background';

export const control = cn(
  'block w-full rounded-md border border-solid border-input bg-background px-3 text-sm',
  'placeholder:text-muted-foreground [&[readonly]]:bg-muted disabled:opacity-60',
  'aria-[invalid=true]:border-destructive',
  focusRing,
);
