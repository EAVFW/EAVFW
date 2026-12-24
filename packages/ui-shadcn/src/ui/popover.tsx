import { forwardRef, useEffect } from 'react';
import type { ComponentPropsWithoutRef, PropsWithChildren } from 'react';
import * as Popover from '@radix-ui/react-popover';

import { cn } from '../cn';

export interface PopoverRootProps extends PropsWithChildren {
  open: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

/** Escape closes the pop-up and nothing else, also when there is a dialog around it. */
export function PopoverRoot({ open, onOpenChange, children }: PopoverRootProps) {
  useEffect(() => {
    if (!open) return undefined;
    const close = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      // Before a dialog hears it: that listens on the document.
      event.stopPropagation();
      onOpenChange(false);
    };
    window.addEventListener('keydown', close, true);
    return () => window.removeEventListener('keydown', close, true);
  }, [open, onOpenChange]);
  return (
    <Popover.Root open={open} onOpenChange={onOpenChange}>
      {children}
    </Popover.Root>
  );
}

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
