import { useRef, useState } from 'react';
import type { ReactNode } from 'react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import type { Command } from '@eavfw/core/kit';

import { Icon } from './icons';
import { useKitContainer } from './KitRoot';
import { useCloseOnEscape } from './useCloseOnEscape';

export interface CommandMenuProps {
  label: string;
  commands: Command[];
  /** The button that opens it. */
  children: ReactNode;
}

/** A command's own extra choices follow it in the same list. */
export function CommandMenu({ label, commands, children }: CommandMenuProps) {
  const opener = useRef<HTMLButtonElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  useCloseOnEscape(isOpen, setIsOpen);
  const items = commands.flatMap((command) => [command, ...(command.more?.commands ?? [])]);
  const hasIcons = items.some((command) => command.icon);
  return (
    <DropdownMenu.Root modal={false} open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenu.Trigger ref={opener} asChild>
        {children}
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal container={useKitContainer()}>
        <DropdownMenu.Content
          align="end"
          sideOffset={6}
          collisionPadding={8}
          aria-label={label}
          className="z-50 max-h-[var(--radix-dropdown-menu-content-available-height)] min-w-44 overflow-y-auto rounded-lg border border-border bg-card p-1 text-foreground shadow-lg"
        >
          {items.map((command) => (
            <DropdownMenu.Item
              key={command.key}
              title={command.title}
              disabled={command.isDisabled || command.isBusy}
              onSelect={() => {
                // First, so that a dialog the command opens gives focus back to a button that stays.
                opener.current?.focus();
                command.onRun();
              }}
              className="flex h-9 cursor-pointer items-center gap-2.5 rounded-sm px-2.5 text-sm outline-none data-[disabled]:cursor-default data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground data-[disabled]:opacity-50"
            >
              {hasIcons && (
                <span className="flex w-4 justify-center">
                  <Icon name={command.icon} className="text-primary" />
                </span>
              )}
              {command.label}
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
