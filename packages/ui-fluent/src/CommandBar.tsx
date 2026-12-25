import { useContext, useState } from 'react';
import {
  Button,
  makeStyles,
  Menu,
  MenuItem,
  MenuList,
  MenuPopover,
  MenuTrigger,
  mergeClasses,
  Overflow,
  OverflowItem,
  Spinner,
  tokens,
  useArrowNavigationGroup,
  useIsOverflowItemVisible,
  useOverflowMenu,
} from '@fluentui/react-components';
import { ChevronDown20Regular, MoreHorizontal20Regular } from '@fluentui/react-icons';
import type { Command, CommandBarProps } from '@eavfw/core/kit';

import { Icon } from './icons';
import { metrics } from './metrics';
import { IsInToolbarContext, useSharedStyles } from './shared';

const DIVIDER = `1px solid ${tokens.colorNeutralBackground5}`;

const useStyles = makeStyles({
  bar: { flex: 'none', display: 'flex', minWidth: 0 },
  onPage: { margin: metrics.cardMargin },
  inToolbar: { borderBottom: DIVIDER },
  commands: {
    flex: '1 1 0',
    minWidth: 0,
    minHeight: metrics.commandHeight,
    display: 'flex',
    overflow: 'hidden',
    borderLeft: DIVIDER,
  },
  command: { flex: 'none', display: 'flex', alignItems: 'center' },
  button: {
    minWidth: 0,
    height: metrics.commandHeight,
    padding: '0 8px',
    gap: '8px',
    borderRadius: 0,
    border: 'none',
    color: tokens.colorNeutralForeground1,
    fontWeight: tokens.fontWeightRegular,
    whiteSpace: 'nowrap',
    ':hover': { backgroundColor: tokens.colorNeutralBackground1Hover },
    ':hover:active': { backgroundColor: tokens.colorNeutralBackground1Pressed },
    // The pictures are larger than the room they have, so that the texts stay where they were.
    '& .fui-Button__icon': {
      width: '16px',
      height: '16px',
      margin: 0,
      color: tokens.colorBrandForeground1,
      '& svg': { flex: 'none' },
    },
    ':hover .fui-Button__icon': { color: tokens.colorBrandForeground1 },
  },
  disabled: {
    color: tokens.colorNeutralForeground3,
    ':hover': { color: tokens.colorNeutralForeground3, backgroundColor: 'transparent' },
    ':hover:active': { color: tokens.colorNeutralForeground3, backgroundColor: 'transparent' },
    '& .fui-Button__icon': { color: tokens.colorNeutralForegroundDisabled },
    ':hover .fui-Button__icon': { color: tokens.colorNeutralForegroundDisabled },
  },
  back: { width: metrics.backWidth, maxWidth: 'none' },
  menu: {
    width: metrics.commandMenuWidth,
    '& .fui-Button__icon': { color: tokens.colorNeutralForeground1 },
  },
  menuDisabled: { '& .fui-Button__icon': { color: tokens.colorNeutralForeground3 } },
  split: {
    width: '1px',
    height: '28px',
    marginRight: '-1px',
    backgroundColor: tokens.colorNeutralForegroundDisabled,
  },
});

/** One tab stop with arrow keys. What does not fit moves to a menu, last command first. */
export function CommandBar({ label, back, commands, texts }: CommandBarProps) {
  const styles = useStyles();
  const shared = useSharedStyles();
  const isInToolbar = useContext(IsInToolbarContext);
  // Fluent only measures at once what is added after the room itself is there.
  const [room, setRoom] = useState<HTMLElement | null>(null);
  const arrows = useArrowNavigationGroup({ axis: 'horizontal', circular: true });
  return (
    <div
      {...arrows}
      role="toolbar"
      aria-label={label}
      data-region="commands"
      className={mergeClasses(
        styles.bar,
        isInToolbar ? styles.inToolbar : mergeClasses(shared.card, styles.onPage),
      )}
    >
      {back && <CommandButton command={back} isIconOnly />}
      <Overflow padding={0}>
        <div ref={setRoom} className={styles.commands}>
          {(room ? commands : []).map((command) => (
            <OverflowItem key={command.key} id={command.key}>
              <div className={styles.command}>
                <CommandButton command={command} />
                {command.more && (
                  <>
                    <span className={styles.split} />
                    <CommandMenu label={command.more.label} commands={command.more.commands} />
                  </>
                )}
              </div>
            </OverflowItem>
          ))}
          <OverflowMenu label={texts.overflow} commands={commands} />
        </div>
      </Overflow>
    </div>
  );
}

const run = (command: Command) => {
  if (!command.isDisabled && !command.isBusy) command.onRun();
};

function CommandButton({ command, isIconOnly }: { command: Command; isIconOnly?: boolean }) {
  const styles = useStyles();
  const icon = command.isBusy ? (
    <Spinner size="extra-tiny" aria-hidden />
  ) : (
    <Icon name={command.icon} />
  );
  return (
    <Button
      appearance="subtle"
      disabledFocusable={command.isDisabled || command.isBusy}
      aria-busy={command.isBusy || undefined}
      aria-label={isIconOnly ? command.label : undefined}
      title={isIconOnly ? command.label : command.title}
      className={mergeClasses(
        styles.button,
        isIconOnly && styles.back,
        command.isDisabled && styles.disabled,
      )}
      icon={command.icon || command.isBusy ? icon : undefined}
      onClick={() => run(command)}
    >
      {isIconOnly ? undefined : command.label}
    </Button>
  );
}

interface CommandMenuProps {
  label: string;
  commands: Command[];
}

function CommandMenu({ label, commands }: CommandMenuProps) {
  const styles = useStyles();
  const isDisabled = commands.every((command) => command.isDisabled);
  return (
    <Menu>
      <MenuTrigger disableButtonEnhancement>
        <Button
          appearance="subtle"
          aria-label={label}
          title={label}
          disabledFocusable={isDisabled}
          icon={<ChevronDown20Regular />}
          className={mergeClasses(
            styles.button,
            isDisabled && styles.disabled,
            styles.menu,
            isDisabled && styles.menuDisabled,
          )}
        />
      </MenuTrigger>
      <MenuPopover>
        <MenuList>
          {commands.map((command) => (
            <CommandMenuItem key={command.key} command={command} />
          ))}
        </MenuList>
      </MenuPopover>
    </Menu>
  );
}

function CommandMenuItem({ command }: { command: Command }) {
  return (
    <MenuItem
      icon={command.icon ? <Icon name={command.icon} /> : undefined}
      title={command.title}
      disabled={command.isDisabled || command.isBusy}
      onClick={() => run(command)}
    >
      {command.label}
    </MenuItem>
  );
}

function OverflowMenu({ label, commands }: CommandMenuProps) {
  const styles = useStyles();
  const { ref, isOverflowing } = useOverflowMenu<HTMLButtonElement>();
  if (!isOverflowing) return null;
  return (
    <Menu>
      <MenuTrigger disableButtonEnhancement>
        <Button
          ref={ref}
          appearance="subtle"
          aria-label={label}
          title={label}
          icon={<MoreHorizontal20Regular />}
          className={mergeClasses(styles.button, styles.menu)}
        />
      </MenuTrigger>
      <MenuPopover>
        <MenuList>
          {commands.map((command) => (
            <OverflowMenuItems key={command.key} command={command} />
          ))}
        </MenuList>
      </MenuPopover>
    </Menu>
  );
}

function OverflowMenuItems({ command }: { command: Command }) {
  const isInBar = useIsOverflowItemVisible(command.key);
  if (isInBar) return null;
  return (
    <>
      <CommandMenuItem command={command} />
      {command.more?.commands.map((extra) => (
        <CommandMenuItem key={extra.key} command={extra} />
      ))}
    </>
  );
}
