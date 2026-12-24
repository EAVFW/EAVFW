import { useLayoutEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { moveInToolbar, stepFocus, useFittingCount, useTabStop } from '@eavfw/core/kit';
import type { Command, CommandBarProps, TabStopProps } from '@eavfw/core/kit';

import { Icon } from './shared';

/** One tab stop: Tab reaches the last used command, arrows move between them. */
export function CommandBar({ label, back, commands, texts }: CommandBarProps) {
  const row = useRef<HTMLDivElement>(null);
  const fitting = useFittingCount(row, commands);
  const reachable = [...(back ? [back] : []), ...commands.slice(0, fitting)];
  const stop = useTabStop(reachable.map((command) => command.key));
  const hidden = commands.slice(fitting);

  const button = (command: Command, isIconOnly = false) => (
    <CommandButton
      key={command.key}
      command={command}
      isIconOnly={isIconOnly}
      stop={stop(command.key)}
    />
  );
  return (
    <div
      role="toolbar"
      aria-label={label}
      data-region="commands"
      style={{ display: 'flex' }}
      onKeyDown={moveInToolbar}
    >
      {back && button(back, true)}
      <div ref={row} style={{ display: 'flex', flex: 1, minWidth: 0, overflow: 'hidden' }}>
        {commands.map((command, index) => (
          <div
            key={command.key}
            style={{ flex: 'none', visibility: index < fitting ? 'visible' : 'hidden' }}
          >
            {button(command)}
          </div>
        ))}
      </div>
      {hidden.length > 0 && (
        <CommandMenu label={texts.overflow} commands={hidden} isTabStop={reachable.length === 0} />
      )}
    </div>
  );
}

interface CommandButtonProps {
  command: Command;
  isIconOnly: boolean;
  stop: TabStopProps;
}

function CommandButton({ command, isIconOnly, stop }: CommandButtonProps) {
  return (
    <>
      <button
        type="button"
        {...stop}
        aria-label={isIconOnly ? command.label : undefined}
        title={command.title}
        aria-disabled={command.isDisabled}
        aria-busy={command.isBusy}
        onClick={() => !command.isDisabled && !command.isBusy && command.onRun()}
      >
        <Icon name={command.icon} />
        {!isIconOnly && command.label}
      </button>
      {command.more && (
        <CommandMenu
          label={command.more.label}
          commands={command.more.commands}
          isTabStop={false}
        />
      )}
    </>
  );
}

interface CommandMenuProps {
  label: string;
  commands: Command[];
  isTabStop: boolean;
}

function CommandMenu({ label, commands, isTabStop }: CommandMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const items = commands.flatMap((c) => [c, ...(c.more?.commands ?? [])]);
  useLayoutEffect(() => {
    if (isOpen) menu.current?.querySelector('button')?.focus();
  }, [isOpen]);

  const close = () => {
    setIsOpen(false);
    opener.current?.focus();
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    event.stopPropagation();
    if (event.key === 'Escape') {
      event.stopPropagation();
      // Or the browser closes a dialog around it.
      event.preventDefault();
      close();
    }
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step) stepFocus([...event.currentTarget.querySelectorAll('button')], step, true);
  };
  return (
    <span
      onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setIsOpen(false)}
    >
      <button
        ref={opener}
        type="button"
        tabIndex={isTabStop ? 0 : -1}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
      >
        ...
      </button>
      {isOpen && (
        <div
          ref={menu}
          role="menu"
          aria-label={label}
          style={{ position: 'fixed', zIndex: 1 }}
          onKeyDown={onKeyDown}
        >
          {items.map((command) => (
            <button
              key={command.key}
              type="button"
              role="menuitem"
              tabIndex={-1}
              title={command.title}
              aria-disabled={command.isDisabled}
              onClick={() => {
                if (command.isDisabled || command.isBusy) return;
                close();
                command.onRun();
              }}
            >
              <Icon name={command.icon} />
              {command.label}
            </button>
          ))}
        </div>
      )}
    </span>
  );
}
