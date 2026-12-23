import type { ReactNode } from 'react';
import * as Popover from '@radix-ui/react-popover';
import { Info } from 'lucide-react';
import type { FieldProps } from '@eavfw/core/kit';

import { IconButton } from './ui/button';
import { PopoverBox } from './ui/popover';

export type AnyField = Omit<FieldProps<unknown>, 'onChange'>;

/** What the control needs to belong to its label and its errors. */
export const controlProps = (field: AnyField) => ({
  id: field.id,
  'aria-required': field.required || undefined,
  'aria-invalid': field.errors.length > 0 || undefined,
  'aria-describedby': field.errors.length > 0 ? `${field.id}-errors` : undefined,
});

export interface FieldShellProps {
  field: AnyField;
  /** Beside the label instead of below it. */
  isInline?: boolean;
  children: ReactNode;
}

export function FieldShell({ field, isInline = false, children }: FieldShellProps) {
  const label = (
    <div
      className={
        field.isLabelHidden && !field.description
          ? 'sr-only'
          : 'flex min-h-6 min-w-0 items-center gap-1'
      }
    >
      <label
        htmlFor={field.id}
        className={field.isLabelHidden ? 'sr-only' : 'min-w-0 break-words text-sm font-medium'}
      >
        {field.label}
        {field.required && (
          <span aria-hidden className="ml-1 text-destructive">
            *
          </span>
        )}
      </label>
      {field.description && <Description {...field.description} />}
    </div>
  );
  return (
    <div className="relative w-full max-w-2xl">
      {isInline ? (
        <div className="flex min-h-9 items-center gap-3">
          {children}
          {label}
        </div>
      ) : (
        <div className="space-y-1">
          {label}
          {children}
        </div>
      )}
      {field.errors.length > 0 && (
        <div id={`${field.id}-errors`} className="mt-1.5 text-sm text-destructive">
          {field.errors.map((error) => (
            <p key={error}>{error}</p>
          ))}
        </div>
      )}
    </div>
  );
}

function Description({ text, buttonLabel }: { text: string; buttonLabel: string }) {
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <IconButton label={buttonLabel} size="tiny" className="text-muted-foreground">
          <Info aria-hidden className="h-4 w-4" />
        </IconButton>
      </Popover.Trigger>
      <PopoverBox aria-label={buttonLabel} className="w-72 whitespace-pre-line px-4 py-3">
        {text}
      </PopoverBox>
    </Popover.Root>
  );
}
