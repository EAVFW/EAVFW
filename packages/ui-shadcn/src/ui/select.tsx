import type { SelectHTMLAttributes } from 'react';
import { ChevronDown } from 'lucide-react';

import { cn, control } from '../cn';

/** The browser's own list, so it works with touch, keyboard and inside other pop-ups. */
export function Select({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className="relative block min-w-44">
      <select
        className={cn(
          control,
          // To CSS, a select is always read-only.
          'cursor-pointer appearance-none truncate pr-9 read-only:bg-card disabled:cursor-default disabled:bg-muted',
          className,
        )}
        {...props}
      />
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute right-3 top-2.5 h-4 w-4 text-muted-foreground"
      />
    </span>
  );
}
