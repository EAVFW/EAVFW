import { useLayoutEffect, useRef, useState } from 'react';
import type { KeyboardEvent, RefObject } from 'react';
import type { Command, CommandBarProps } from '@eavfw/core/kit';

import { Icon } from './shared';

/** One tab stop: Tab reaches the last used command, arrows move between them. */
export function CommandBar({ label, back, commands, texts }: CommandBarProps) {
  const row = useRef<HTMLDivElement>(null);
  const fitting = useFittingCount(row, commands);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const reachable = [...(back ? [back] : []), ...commands.slice(0, fitting)];
  const tabStop = reachable.some((c) => c.key === activeKey) ? activeKey : reachable[0]?.key;
  const hidden = commands.slice(fitting);

  const button = (command: Command, isIconOnly = false) => (
    <CommandButton
      key={command.key}
      command={command}
      isIconOnly={isIconOnly}
      isTabStop={command.key === tabStop}
      onFocus={() => setActiveKey(command.key)}
    />
  );
  return (
    <div
      role="toolbar"
      aria-label={label}
      data-region="commands"
      style={{ display: 'flex' }}
      onKeyDown={moveFocus}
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
        <CommandMenu label={texts.overflow} commands={hidden} isTabStop={!tabStop} />
      )}
    </div>
  );
}

interface CommandButtonProps {
  command: Command;
  isIconOnly: boolean;
  isTabStop: boolean;
  onFocus: () => void;
}

function CommandButton({ command, isIconOnly, isTabStop, onFocus }: CommandButtonProps) {
  return (
    <>
      <button
        type="button"
        tabIndex={isTabStop ? 0 : -1}
        aria-label={isIconOnly ? command.label : undefined}
        aria-disabled={command.isDisabled}
        aria-busy={command.isBusy}
        onFocus={onFocus}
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
    if (event.key === 'Escape') close();
    if (event.key === 'ArrowDown') focusNext(event.currentTarget, 1);
    if (event.key === 'ArrowUp') focusNext(event.currentTarget, -1);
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

function moveFocus(event: KeyboardEvent<HTMLElement>) {
  if (event.key === 'ArrowRight') focusNext(event.currentTarget, 1);
  if (event.key === 'ArrowLeft') focusNext(event.currentTarget, -1);
}

function focusNext(container: HTMLElement, step: 1 | -1) {
  const buttons = [...container.querySelectorAll('button')].filter(
    (b) => getComputedStyle(b).visibility !== 'hidden',
  );
  const index = buttons.findIndex((b) => b === document.activeElement);
  buttons[(index + step + buttons.length) % buttons.length]?.focus();
}

/** How many of the row's children are drawn in full. */
function useFittingCount(row: RefObject<HTMLElement>, commands: Command[]): number {
  const [count, setCount] = useState(commands.length);
  useLayoutEffect(() => {
    const element = row.current;
    if (!element) return undefined;
    const measure = () => {
      const { right } = element.getBoundingClientRect();
      const ends = [...element.children].map((child) => child.getBoundingClientRect().right);
      setCount(ends.filter((end) => end <= right + 0.5).length);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [row, commands]);
  return count;
}
