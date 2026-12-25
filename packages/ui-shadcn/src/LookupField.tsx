import * as Popover from '@radix-ui/react-popover';
import { Check, ChevronDown, Plus, X } from 'lucide-react';
import { useLookupKeys } from '@eavfw/core/kit';
import type { LookupFieldProps, LookupKeys } from '@eavfw/core/kit';

import { cn, control, insetFocusRing } from './cn';
import { FieldShell } from './FieldShell';
import { IconButton } from './ui/button';
import { PopoverBox, PopoverRoot } from './ui/popover';

/**
 * Shows the chosen name until something is typed. The list stays beside the field in the document,
 * so Tab goes from the field to "create" and on to the next field.
 */
export function LookupField(props: LookupFieldProps) {
  const { isOpen, onOpenChange, texts } = props;
  const keys = useLookupKeys(props);
  return (
    <FieldShell field={props}>
      <div {...keys.boxProps}>
        <PopoverRoot open={isOpen} onOpenChange={onOpenChange}>
          <Popover.Anchor className="relative">
            <input
              {...keys.inputProps}
              placeholder={isOpen ? texts.search : (props.placeholder ?? texts.choose)}
              className={cn(control, 'truncate pr-16')}
            />
            <ChevronDown
              aria-hidden
              className="pointer-events-none absolute right-3 top-2.5 h-4 w-4 text-muted-foreground"
            />
            {keys.clear && (
              <IconButton
                label={texts.clear}
                size="tiny"
                className="absolute right-8 top-1.5 text-muted-foreground"
                onClick={keys.clear}
              >
                <X aria-hidden className="h-4 w-4" />
              </IconButton>
            )}
          </Popover.Anchor>
          <PopoverBox
            role="group"
            aria-label={props.label}
            sideOffset={4}
            className="w-[var(--radix-popover-trigger-width)] overflow-hidden p-0"
            onOpenAutoFocus={(event) => event.preventDefault()}
            onCloseAutoFocus={(event) => event.preventDefault()}
            // The field closes it, and gets the focus back.
            onEscapeKeyDown={(event) => event.preventDefault()}
            // Leaving is told by the focus, which moves before a click does anything.
            onInteractOutside={(event) => event.preventDefault()}
            // Focus stays in the field.
            onMouseDown={(event) => event.preventDefault()}
          >
            <LookupList {...props} keys={keys} />
          </PopoverBox>
        </PopoverRoot>
      </div>
    </FieldShell>
  );
}

const showActive = (option: HTMLElement | null) => option?.scrollIntoView({ block: 'nearest' });

function LookupList({ keys, ...props }: LookupFieldProps & { keys: LookupKeys }) {
  const { options, value, isLoading, texts } = props;
  return (
    <>
      <ul {...keys.listProps} className="m-0 max-h-64 list-none overflow-y-auto p-1 empty:hidden">
        {options.map((option) => (
          <li
            key={option.id}
            {...keys.optionProps(option)}
            ref={option === keys.active ? showActive : undefined}
            className={cn(
              'flex cursor-pointer items-center gap-2 rounded-sm px-2.5 py-2 hover:bg-accent',
              option === keys.active && 'bg-accent text-accent-foreground',
            )}
          >
            <span className="min-w-0 flex-1 truncate">{option.label}</span>
            {option.id === value && <Check aria-hidden className="h-4 w-4 shrink-0 text-primary" />}
          </li>
        ))}
      </ul>
      {isLoading && (
        <p role="status" className="m-0 px-3.5 py-3 text-muted-foreground">
          {texts.loading}
        </p>
      )}
      {!isLoading && options.length === 0 && (
        <p className="m-0 px-3.5 py-3 text-muted-foreground">{texts.empty}</p>
      )}
      {keys.create && (
        <div className="border-t border-border p-1">
          <button
            type="button"
            onClick={keys.create}
            // The box around it would send focus round in a ring.
            onKeyDown={(event) => event.key === 'Tab' && event.stopPropagation()}
            className={cn(
              'flex w-full cursor-pointer items-center gap-2 rounded-sm px-2.5 py-2 text-left font-medium text-primary hover:bg-accent',
              insetFocusRing,
            )}
          >
            <Plus aria-hidden className="h-4 w-4" />
            {texts.create}
          </button>
        </div>
      )}
    </>
  );
}
