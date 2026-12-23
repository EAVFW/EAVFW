import { forwardRef } from 'react';
import type { ComponentPropsWithoutRef } from 'react';
import * as Popover from '@radix-ui/react-popover';

import { cn } from '../cn';

/** The box of every pop-up that is not a menu. */
export const PopoverBox = forwardRef<
  HTMLDivElement,
  ComponentPropsWithoutRef<typeof Popover.Content>
>(function PopoverBox({ className, ...props }, ref) {
  return (
    <Popover.Content
      ref={ref}
      align="start"
      sideOffset={6}
      collisionPadding={8}
      className={cn(
        'z-50 max-h-[var(--radix-popover-content-available-height)] max-w-[calc(100vw-1rem)] overflow-y-auto',
        'rounded-lg border border-border bg-card p-4 text-sm text-foreground shadow-lg outline-none',
        className,
      )}
      {...props}
    />
  );
});
