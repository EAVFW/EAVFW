import type { MouseEventHandler } from 'react';
import * as CheckboxPrimitive from '@radix-ui/react-checkbox';
import { Check, Minus } from 'lucide-react';

import { cn, insetFocusRing } from '../cn';

export interface CheckboxProps {
  label: string;
  checked: boolean | 'indeterminate';
  tabIndex?: number;
  onClick: MouseEventHandler<HTMLButtonElement>;
}

/** The button is as wide as its column, so it is easy to hit. The box is drawn inside. */
export function Checkbox({ label, checked, tabIndex, onClick }: CheckboxProps) {
  return (
    <CheckboxPrimitive.Root
      aria-label={label}
      checked={checked}
      tabIndex={tabIndex}
      onClick={onClick}
      className={cn(
        'group/box flex h-10 w-12 cursor-pointer items-center justify-center rounded-sm',
        insetFocusRing,
      )}
    >
      <span className="flex h-4 w-4 items-center justify-center rounded-sm border border-input bg-card text-primary-foreground group-data-[state=checked]/box:border-primary group-data-[state=indeterminate]/box:border-primary group-data-[state=checked]/box:bg-primary group-data-[state=indeterminate]/box:bg-primary">
        <CheckboxPrimitive.Indicator>
          {checked === 'indeterminate' ? (
            <Minus aria-hidden className="block h-3 w-3" strokeWidth={3} />
          ) : (
            <Check aria-hidden className="block h-3 w-3" strokeWidth={3} />
          )}
        </CheckboxPrimitive.Indicator>
      </span>
    </CheckboxPrimitive.Root>
  );
}
