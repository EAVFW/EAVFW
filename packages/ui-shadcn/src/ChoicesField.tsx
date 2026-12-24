import { useState } from 'react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Check, ChevronDown } from 'lucide-react';
import { controlProps } from '@eavfw/core/kit';
import type { ChoicesFieldProps } from '@eavfw/core/kit';

import { cn, control } from './cn';
import { FieldShell } from './FieldShell';
import { useKitContainer } from './KitRoot';
import { useCloseOnEscape } from './useCloseOnEscape';

/** A list that stays open, so several can be turned on or off in one go. */
export function ChoicesField(props: ChoicesFieldProps) {
  const { options, onChange } = props;
  const [isOpen, setIsOpen] = useState(false);
  useCloseOnEscape(isOpen, setIsOpen);
  const chosen = props.value ?? [];
  const shown = options
    .filter(({ value }) => chosen.includes(value))
    .map(({ label }) => label)
    .join(', ');
  const toggle = (value: number) => {
    const next = chosen.includes(value) ? chosen.filter((v) => v !== value) : [...chosen, value];
    onChange(next.length > 0 ? next : null);
  };
  return (
    <FieldShell field={props}>
      <DropdownMenu.Root modal={false} open={isOpen} onOpenChange={setIsOpen}>
        <DropdownMenu.Trigger
          {...controlProps(props)}
          role="combobox"
          aria-labelledby={`${props.id}-label ${props.id}-value`}
          disabled={props.readOnly}
          // To the browser every button is read-only, so only a disabled one may look like it.
          className={cn(
            control,
            'relative cursor-pointer truncate pr-9 text-left read-only:bg-card disabled:cursor-default',
          )}
        >
          <span id={`${props.id}-value`} className={cn(!shown && 'text-muted-foreground')}>
            {shown || props.placeholder}
          </span>
          <ChevronDown
            aria-hidden
            className="pointer-events-none absolute right-3 top-2.5 h-4 w-4 text-muted-foreground"
          />
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal container={useKitContainer()}>
          <DropdownMenu.Content
            align="start"
            sideOffset={6}
            collisionPadding={8}
            className="z-50 max-h-[var(--radix-dropdown-menu-content-available-height)] min-w-[var(--radix-dropdown-menu-trigger-width)] overflow-y-auto rounded-lg border border-border bg-card p-1 text-foreground shadow-lg"
          >
            {options.map(({ value, label }) => (
              <DropdownMenu.CheckboxItem
                key={value}
                checked={chosen.includes(value)}
                onCheckedChange={() => toggle(value)}
                onSelect={(event) => event.preventDefault()}
                className="flex h-9 cursor-pointer items-center gap-2.5 rounded-sm px-2.5 text-sm outline-none data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground"
              >
                <span className="flex w-4 justify-center text-primary">
                  <DropdownMenu.ItemIndicator>
                    <Check aria-hidden className="h-4 w-4" />
                  </DropdownMenu.ItemIndicator>
                </span>
                {label}
              </DropdownMenu.CheckboxItem>
            ))}
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    </FieldShell>
  );
}
