import type { KeyboardEvent } from 'react';
import type {
  ButtonProps,
  Command,
  CommandBarProps,
  DateFieldProps,
  DialogProps,
  FieldProps,
  FrameProps,
  LookupFieldProps,
  MessageProps,
  PagerProps,
  TableProps,
  TabsProps,
  TopBarProps,
} from '@eavfw/core/kit';

import { htmlKit as sound } from './htmlKit';

export function SilentPager({ summary, current, onNext }: PagerProps) {
  return (
    <div>
      {summary} {current}
      <button type="button" onClick={onNext ?? undefined} />
    </div>
  );
}

/** Cuts off what has no room, without a menu. */
export function ClippedCommandBar({ label, commands }: CommandBarProps) {
  return (
    <div
      role="toolbar"
      aria-label={label}
      data-region="commands"
      style={{ display: 'flex', overflow: 'hidden' }}
    >
      {commands.map((command) => (
        <button key={command.key} type="button" style={{ flex: 'none' }} onClick={command.onRun}>
          {command.label}
        </button>
      ))}
    </div>
  );
}

export function EagerCommandBar(props: CommandBarProps) {
  const isReady = (command: Command) => ({ ...command, isDisabled: false, isBusy: false });
  return <sound.CommandBar {...props} commands={props.commands.map(isReady)} />;
}

export function StubbornDialog(props: DialogProps) {
  return (
    <div onKeyDownCapture={(event) => event.key === 'Escape' && event.stopPropagation()}>
      <sound.Dialog {...props} />
    </div>
  );
}

export function HastyDialog(props: DialogProps) {
  return <sound.Dialog {...props} closesOnClickOutside />;
}

export function CrossedDialog(props: DialogProps) {
  return <sound.Dialog {...props} texts={{ close: props.texts.close ?? 'Annuller' }} />;
}

/** Hears Escape before what is open inside it. */
export function EarlyDialog(props: DialogProps) {
  const close = (event: KeyboardEvent) => event.key === 'Escape' && props.onClose();
  return (
    <div onKeyDownCapture={close}>
      <sound.Dialog {...props} />
    </div>
  );
}

export function LooseDialog({ isOpen, title, footer, children }: DialogProps) {
  return isOpen ? (
    <div role="alertdialog" aria-label={title}>
      {children}
      {footer}
    </div>
  ) : null;
}

export function ChattyMessage(props: MessageProps) {
  return (
    <sound.Message {...props}>
      {props.children} <span>Read more</span>
    </sound.Message>
  );
}

export function EnglishSearch({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <input
      type="search"
      aria-label="Search"
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
  );
}

export function KeylessButton({ children, onClick }: ButtonProps) {
  return (
    <button type="button" onClick={onClick}>
      {[children].map((child) => (
        <span>{child}</span>
      ))}
    </button>
  );
}

export function ButtonLinks(props: TableProps) {
  const rows = props.rows.map((row) => ({
    ...row,
    cells: row.cells.map((cell) => ({ ...cell, href: null })),
  }));
  return <sound.Table {...props} rows={rows} />;
}

export function OwnSelectionTable(props: TableProps) {
  const selection = props.selection && { ...props.selection, selectedIds: [] };
  return <sound.Table {...props} selection={selection} />;
}

/** Columns past the edge are drawn where nobody can get to them. */
export function ClippedTable(props: TableProps) {
  return (
    <div style={{ overflow: 'clip' }}>
      <div style={{ width: 1200 }}>
        <sound.Table {...props} />
      </div>
    </div>
  );
}

/** Leaves out columns although there is room for them, or a way to reach them. */
export function FiveColumnTable(props: TableProps) {
  return <sound.Table {...props} columns={props.columns.slice(0, 5)} />;
}

export function LockedTable(props: TableProps) {
  return <sound.Table {...props} onOpen={props.selection ? props.onOpen : () => undefined} />;
}

export function MouseTable(props: TableProps) {
  return (
    <div onKeyDownCapture={(event) => event.stopPropagation()}>
      <sound.Table {...props} />
    </div>
  );
}

export function OpenTabs(props: TabsProps) {
  return (
    <sound.Tabs {...props} items={props.items.map((tab) => ({ ...tab, disabledHint: null }))} />
  );
}

export function EagerTabs(props: TabsProps) {
  const open = ({ id }: Element) => {
    const tab = props.items.find(({ key }) => id === `${props.idBase}-tab-${key}`);
    if (tab && tab.key !== props.selectedKey) props.onSelect(tab.key);
  };
  return (
    <div onFocus={(event) => open(event.target)}>
      <sound.Tabs {...props} />
    </div>
  );
}

export function LooseErrorField({ errors, ...props }: FieldProps<string>) {
  return (
    <>
      <sound.TextField {...props} errors={[]} />
      <p>{errors.join(' ')}</p>
    </>
  );
}

/** The browser accepts the placeholder and never draws it. */
export function BrowserDateField({ id, label, placeholder, readOnly }: DateFieldProps) {
  return (
    <input
      id={id}
      aria-label={label}
      type="date"
      placeholder={placeholder ?? undefined}
      readOnly={readOnly}
    />
  );
}

export function ForgetfulLookup(props: LookupFieldProps) {
  const chosen = props.options.find((option) => option.id === props.value);
  return <sound.LookupField {...props} selectedLabel={chosen?.label ?? ''} />;
}

/** Tells the core that the field was left, whatever closed the list. */
export function HastyLookup(props: LookupFieldProps) {
  return (
    <sound.LookupField
      {...props}
      onOpenChange={(isOpen) => (isOpen ? props.onOpenChange(true) : props.onLeave())}
    />
  );
}

export function StickyHeaderFrame({ header, commands, ...props }: FrameProps) {
  return (
    <sound.Frame
      {...props}
      header={null}
      commands={
        <>
          {commands}
          {header}
        </>
      }
    />
  );
}

export function PushingFrame({ progress, children, ...props }: FrameProps) {
  return (
    <sound.Frame {...props} progress={null}>
      {progress}
      {children}
    </sound.Frame>
  );
}

export function AppLinkTopBar(props: TopBarProps) {
  return (
    <div
      onClickCapture={(event) => {
        if (event.target instanceof HTMLAnchorElement) event.preventDefault();
      }}
    >
      <sound.TopBar {...props} />
    </div>
  );
}

export function NamelessTopBar({ user, ...props }: TopBarProps) {
  return <sound.TopBar {...props} user={user && { ...user, name: '' }} />;
}
