import { useState } from 'react';
import type { ReactNode } from 'react';
import * as Popover from '@radix-ui/react-popover';
import { Info } from 'lucide-react';
import { followLink, focusProps } from '@eavfw/core/kit';
import type { AnyField, FieldFrameProps, FieldLink } from '@eavfw/core/kit';

import { cn, focusRing } from './cn';
import { IconButton } from './ui/button';
import { PopoverBox, PopoverRoot } from './ui/popover';

export interface FieldShellProps {
  field: AnyField;
  /** Beside the label instead of below it. */
  isInline?: boolean;
  children: ReactNode;
}

export function FieldShell({ field, isInline = false, children }: FieldShellProps) {
  const isTopHidden = field.isLabelHidden && !field.description && !field.link;
  const label = (
    <div className={isTopHidden ? 'sr-only' : 'flex min-h-6 min-w-0 items-center gap-1'}>
      <label
        id={`${field.id}-label`}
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
      {field.link && <LinkBeside {...field.link} />}
    </div>
  );
  return (
    <div className="relative w-full max-w-2xl" style={field.css} {...focusProps(field)}>
      {isInline ? (
        <div className="flex min-h-9 items-center gap-3" style={field.bodyCss}>
          {children}
          {label}
        </div>
      ) : (
        <div
          className={cn(
            !isTopHidden && 'space-y-1',
            field.bodyCss && 'flex flex-col [&>*:last-child]:grow',
          )}
          style={field.bodyCss}
        >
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
      {!!field.warnings?.length && (
        <div id={`${field.id}-warnings`} className="mt-1.5 text-sm text-warning">
          {field.warnings.map((warning) => (
            <p key={warning}>{warning}</p>
          ))}
        </div>
      )}
    </div>
  );
}

export function FieldFrame({ children, ...field }: FieldFrameProps) {
  return <FieldShell field={field}>{children}</FieldShell>;
}

function LinkBeside({ href, label, onNavigate }: FieldLink) {
  return (
    <a
      href={href}
      onClick={onNavigate && followLink(() => onNavigate(href))}
      className={cn(
        'ml-auto rounded-sm text-sm text-primary no-underline hover:underline',
        focusRing,
      )}
    >
      {label}
    </a>
  );
}

function Description({ text, buttonLabel }: { text: string; buttonLabel: string }) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <PopoverRoot open={isOpen} onOpenChange={setIsOpen}>
      <Popover.Trigger asChild>
        <IconButton label={buttonLabel} size="tiny" className="text-muted-foreground">
          <Info aria-hidden className="h-4 w-4" />
        </IconButton>
      </Popover.Trigger>
      <PopoverBox aria-label={buttonLabel} className="w-72 whitespace-pre-line px-4 py-3">
        {text}
      </PopoverBox>
    </PopoverRoot>
  );
}
