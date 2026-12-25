import { useRef } from 'react';
import { ChevronDown, Ellipsis, LoaderCircle } from 'lucide-react';
import { moveInToolbar, useFittingCount, useTabStop } from '@eavfw/core/kit';
import type { Command, CommandBarProps } from '@eavfw/core/kit';

import { CommandMenu } from './CommandMenu';
import { Icon } from './icons';
import { IconButton, UiButton } from './ui/button';

/** One tab stop: Tab reaches the last used button, arrows move between them. */
export function CommandBar({ label, back, commands, texts }: CommandBarProps) {
  const row = useRef<HTMLDivElement>(null);
  const fitting = useFittingCount(row, commands);
  const visible = commands.slice(0, fitting);
  const hidden = commands.slice(fitting);
  const stop = useTabStop([
    ...(back ? [back.key] : []),
    ...visible.flatMap((c) => (c.more ? [c.key, moreKey(c)] : [c.key])),
    ...(hidden.length > 0 ? [OVERFLOW] : []),
  ]);

  return (
    <div
      role="toolbar"
      aria-label={label}
      data-region="commands"
      className="flex min-w-0 items-center"
      onKeyDown={moveInToolbar}
    >
      {back && (
        <>
          <IconButton label={back.label} {...runProps(back)} {...stop(back.key)}>
            <CommandIcon command={back} />
          </IconButton>
          <span aria-hidden className="mx-1.5 h-5 w-px shrink-0 bg-border" />
        </>
      )}
      {/* Room for the focus ring, which overflow would cut off. */}
      <div ref={row} className="-my-1 flex min-w-0 flex-1 gap-1 overflow-hidden p-1">
        {commands.map((command, index) => (
          <div
            key={command.key}
            className={index < fitting ? 'flex shrink-0' : 'invisible flex shrink-0'}
          >
            <UiButton
              variant="ghost"
              size="sm"
              title={command.title}
              {...runProps(command)}
              {...stop(command.key)}
            >
              <CommandIcon command={command} />
              {command.label}
            </UiButton>
            {command.more && (
              <CommandMenu label={command.more.label} commands={command.more.commands}>
                <IconButton label={command.more.label} className="w-6" {...stop(moreKey(command))}>
                  <ChevronDown aria-hidden className="h-4 w-4" />
                </IconButton>
              </CommandMenu>
            )}
          </div>
        ))}
      </div>
      {hidden.length > 0 && (
        <CommandMenu label={texts.overflow} commands={hidden}>
          <IconButton label={texts.overflow} {...stop(OVERFLOW)}>
            <Ellipsis aria-hidden className="h-4 w-4" />
          </IconButton>
        </CommandMenu>
      )}
    </div>
  );
}

const OVERFLOW = ' overflow';
const moreKey = (command: Command) => `${command.key} more`;

/** Stays focusable when it cannot run, so focus is not lost while saving. */
const runProps = (command: Command) => ({
  'aria-disabled': command.isDisabled || command.isBusy || undefined,
  'aria-busy': command.isBusy || undefined,
  onClick: () => !command.isDisabled && !command.isBusy && command.onRun(),
});

function CommandIcon({ command }: { command: Command }) {
  if (command.isBusy) {
    return <LoaderCircle aria-hidden className="h-4 w-4 motion-safe:animate-spin" />;
  }
  return <Icon name={command.icon} className="text-primary" />;
}
