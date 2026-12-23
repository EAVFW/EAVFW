import { forwardRef } from 'react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cva } from 'class-variance-authority';
import type { VariantProps } from 'class-variance-authority';

import { cn, focusRing } from '../cn';

const buttonVariants = cva(
  cn(
    'inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors',
    'disabled:cursor-default disabled:opacity-50 aria-disabled:cursor-default aria-disabled:opacity-50',
    focusRing,
  ),
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground enabled:hover:bg-primary/90',
        outline: 'border border-input bg-card text-foreground enabled:hover:bg-accent',
        danger: 'bg-destructive text-destructive-foreground enabled:hover:bg-destructive/90',
        ghost:
          'text-foreground hover:bg-accent hover:text-accent-foreground disabled:bg-transparent aria-disabled:bg-transparent aria-disabled:text-foreground',
      },
      size: { default: 'h-9 px-4', sm: 'h-8 px-2.5', icon: 'h-8 w-8', tiny: 'h-6 w-6' },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
);

export type UiButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants>;

export const UiButton = forwardRef<HTMLButtonElement, UiButtonProps>(function UiButton(
  { className, variant, size, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type="button"
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
});

export interface IconButtonProps extends Omit<UiButtonProps, 'children'> {
  label: string;
  /** The icon. */
  children: ReactNode;
}

/** The label is its name and its tooltip. */
export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, variant = 'ghost', size = 'icon', ...props },
  ref,
) {
  return (
    <UiButton ref={ref} variant={variant} size={size} aria-label={label} title={label} {...props} />
  );
});
