import type { ComponentType } from 'react';
import { describe, expect, it } from 'vitest';
import type {
  ButtonProps,
  Command,
  CommandBarProps,
  DateFieldProps,
  DialogProps,
  FieldProps,
  FrameProps,
  KitPart,
  LookupFieldProps,
  MessageProps,
  PagerProps,
  TableProps,
  TabsProps,
  TopBarProps,
} from '@eavfw/core/kit';

import { htmlKit, HtmlRoot } from '.';
import { checksOf } from './checks';
import { runCheck } from './checks/stage';
import type { NarrowTable } from './types';

interface Fault {
  fault: string;
  part: KitPart;
  Broken: ComponentType<never>;
  /** The check that must see it, and what it must say. */
  check: string;
  complaint: RegExp;
  narrowTable?: NarrowTable;
}

const sound = htmlKit;

function SilentPager({ summary, current, onNext }: PagerProps) {
  return (
    <div>
      {summary} {current}
      <button type="button" onClick={onNext ?? undefined} />
    </div>
  );
}

/** Cuts off what has no room, without a menu. */
function ClippedCommandBar({ label, commands }: CommandBarProps) {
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

function EagerCommandBar(props: CommandBarProps) {
  const isReady = (command: Command) => ({ ...command, isDisabled: false, isBusy: false });
  return <sound.CommandBar {...props} commands={props.commands.map(isReady)} />;
}

function StubbornDialog(props: DialogProps) {
  return (
    <div onKeyDownCapture={(event) => event.key === 'Escape' && event.stopPropagation()}>
      <sound.Dialog {...props} />
    </div>
  );
}

function LooseDialog({ isOpen, title, footer, children }: DialogProps) {
  return isOpen ? (
    <div role="alertdialog" aria-label={title}>
      {children}
      {footer}
    </div>
  ) : null;
}

function ChattyMessage(props: MessageProps) {
  return (
    <sound.Message {...props}>
      {props.children} <span>Read more</span>
    </sound.Message>
  );
}

function EnglishSearch({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <input
      type="search"
      aria-label="Search"
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
  );
}

function KeylessButton({ children, onClick }: ButtonProps) {
  return (
    <button type="button" onClick={onClick}>
      {[children].map((child) => (
        <span>{child}</span>
      ))}
    </button>
  );
}

function ButtonLinks(props: TableProps) {
  const rows = props.rows.map((row) => ({
    ...row,
    cells: row.cells.map((cell) => ({ ...cell, href: null })),
  }));
  return <sound.Table {...props} rows={rows} />;
}

function OwnSelectionTable(props: TableProps) {
  const selection = props.selection && { ...props.selection, selectedIds: [] };
  return <sound.Table {...props} selection={selection} />;
}

/** Columns past the edge are drawn where nobody can get to them. */
function ClippedTable(props: TableProps) {
  return (
    <div style={{ overflow: 'clip' }}>
      <div style={{ width: 1200 }}>
        <sound.Table {...props} />
      </div>
    </div>
  );
}

/** Leaves out columns although there is room for them, or a way to reach them. */
function FiveColumnTable(props: TableProps) {
  return <sound.Table {...props} columns={props.columns.slice(0, 5)} />;
}

function LockedTable(props: TableProps) {
  return <sound.Table {...props} onOpen={props.selection ? props.onOpen : () => undefined} />;
}

function MouseTable(props: TableProps) {
  return (
    <div onKeyDownCapture={(event) => event.stopPropagation()}>
      <sound.Table {...props} />
    </div>
  );
}

function OpenTabs(props: TabsProps) {
  return (
    <sound.Tabs {...props} items={props.items.map((tab) => ({ ...tab, disabledHint: null }))} />
  );
}

function EagerTabs(props: TabsProps) {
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

function LooseErrorField({ errors, ...props }: FieldProps<string>) {
  return (
    <>
      <sound.TextField {...props} errors={[]} />
      <p>{errors.join(' ')}</p>
    </>
  );
}

/** The browser accepts the placeholder and never draws it. */
function BrowserDateField({ id, label, placeholder, readOnly }: DateFieldProps) {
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

function ForgetfulLookup(props: LookupFieldProps) {
  const chosen = props.options.find((option) => option.id === props.value);
  return <sound.LookupField {...props} selectedLabel={chosen?.label ?? ''} />;
}

/** Tells the core that the field was left, whatever closed the list. */
function HastyLookup(props: LookupFieldProps) {
  return (
    <sound.LookupField
      {...props}
      onOpenChange={(isOpen) => (isOpen ? props.onOpenChange(true) : props.onLeave())}
    />
  );
}

function StickyHeaderFrame({ header, commands, ...props }: FrameProps) {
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

function PushingFrame({ progress, children, ...props }: FrameProps) {
  return (
    <sound.Frame {...props} progress={null}>
      {progress}
      {children}
    </sound.Frame>
  );
}

function AppLinkTopBar(props: TopBarProps) {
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

function NamelessTopBar({ user, ...props }: TopBarProps) {
  return <sound.TopBar {...props} user={user && { ...user, name: '' }} />;
}

const FAULTS: Fault[] = [
  {
    fault: 'a button without a name',
    part: 'Pager',
    Broken: SilentPager,
    check: 'draws "Midt i listen"',
    complaint: /button-name/,
  },
  {
    fault: 'a command that has no room is lost',
    part: 'CommandBar',
    Broken: ClippedCommandBar,
    check: 'loses no command when there is no room',
    complaint: /there is no menu for the commands without room/,
  },
  {
    fault: 'a disabled command runs',
    part: 'CommandBar',
    Broken: EagerCommandBar,
    check: 'runs nothing that is disabled or busy, and says so',
    complaint: /a disabled command does not say so/,
  },
  {
    fault: 'a dialog that ignores Escape',
    part: 'Dialog',
    Broken: StubbornDialog,
    check: 'takes focus, closes on Escape and gives focus back',
    complaint: /Escape does not close the dialog once/,
  },
  {
    fault: 'a dialog that lets focus out',
    part: 'Dialog',
    Broken: LooseDialog,
    check: 'keeps focus inside',
    complaint: /focus leaves the dialog/,
  },
  {
    fault: 'a word that is not in the props',
    part: 'Message',
    Broken: ChattyMessage,
    check: 'draws "Lykkedes"',
    complaint: /words that are not in the props/,
  },
  {
    fault: 'a word only a screen reader says',
    part: 'Search',
    Broken: EnglishSearch,
    check: 'draws "Tom"',
    complaint: /words that are not in the props/,
  },
  {
    fault: 'a console error',
    part: 'Button',
    Broken: KeylessButton,
    check: 'draws "Lang tekst"',
    complaint: /console errors/,
  },
  {
    fault: 'cells that are not links',
    part: 'Table',
    Broken: ButtonLinks,
    check: 'is a named table with real links',
    complaint: /a cell with an address is not a link/,
  },
  {
    fault: 'a table that does not show the selection it is given',
    part: 'Table',
    Broken: OwnSelectionTable,
    check: 'selects with checkboxes and shows what is selected',
    complaint: /the checkbox of a selected row is not checked/,
  },
  {
    fault: 'columns that are cut off',
    part: 'Table',
    Broken: ClippedTable,
    check: 'shows every column it has room for, and none that is cut off',
    complaint: /is cut off/,
  },
  {
    fault: 'columns that are left out by a table that scrolls',
    part: 'Table',
    Broken: FiveColumnTable,
    check: 'shows every column it has room for, and none that is cut off',
    complaint: /a table that scrolls leaves out columns/,
  },
  {
    fault: 'a column that is left out although there is room',
    part: 'Table',
    Broken: FiveColumnTable,
    check: 'shows every column it has room for, and none that is cut off',
    complaint: /the columns are not the ones there is room for/,
    narrowTable: { dropsBelow: 50 },
  },
  {
    fault: 'a table that needs a mouse',
    part: 'Table',
    Broken: MouseTable,
    check: 'works from the keyboard',
    complaint: /Space does not select the focused row/,
  },
  {
    fault: 'rows that only open when they can be selected',
    part: 'Table',
    Broken: LockedTable,
    check: 'opens its rows when nothing can be selected',
    complaint: /does not open its rows/,
  },
  {
    fault: 'a locked tab that opens',
    part: 'Tabs',
    Broken: OpenTabs,
    check: 'tells of errors and does not open a locked tab',
    complaint: /a locked tab does not say that it is disabled/,
  },
  {
    fault: 'a tab that opens when it gets focus',
    part: 'Tabs',
    Broken: EagerTabs,
    check: 'moves with the arrow keys',
    complaint: /a tab opens before Enter/,
  },
  {
    fault: 'an error that does not belong to its field',
    part: 'TextField',
    Broken: LooseErrorField,
    check: 'shows every error and ties it to the control',
    complaint: /a field with errors does not say that it is invalid/,
  },
  {
    fault: 'a date without room for its placeholder',
    part: 'DateField',
    Broken: BrowserDateField,
    check: 'shows its placeholder when empty',
    complaint: /the placeholder is not shown/,
  },
  {
    fault: 'a lookup that finds the name among its options',
    part: 'LookupField',
    Broken: ForgetfulLookup,
    check: 'clears a choice, also of a record that is not saved',
    complaint: /the record that is not saved is not shown/,
  },
  {
    fault: 'a lookup that takes Escape for leaving',
    part: 'LookupField',
    Broken: HastyLookup,
    check: 'says when it is left, and keeps the name until something is typed',
    complaint: /Escape is taken for leaving/,
  },
  {
    fault: 'a header that does not scroll',
    part: 'Frame',
    Broken: StickyHeaderFrame,
    check: 'scrolls the header with the content and keeps the rest',
    complaint: /Nothing scrolls here/,
  },
  {
    fault: 'progress that pushes the page down',
    part: 'Frame',
    Broken: PushingFrame,
    check: 'gives progress no space',
    complaint: /progress moves the content/,
  },
  {
    fault: 'links that cannot open in a new tab',
    part: 'TopBar',
    Broken: AppLinkTopBar,
    check: 'links to the start page and explains the link',
    complaint: /the title cannot open in a new tab/,
  },
  {
    fault: 'a profile that does not say whose it is',
    part: 'TopBar',
    Broken: NamelessTopBar,
    check: 'shows the profile and gives focus back',
    complaint: /the profile does not show the user's name/,
  },
];

/** The suite is worth something only if it says no. The same checks pass for the sound kit. */
describe('a kit that is wrong on purpose', () => {
  it.each(FAULTS)('is caught: $fault', async (broken) => {
    const { part, Broken, check: name, complaint, narrowTable = 'scrolls' } = broken;
    const check = checksOf(part).find((candidate) => candidate.name === name);
    if (!check) throw new Error(`${part} has no check named "${name}"`);
    const kit = { ...sound, [part]: Broken };
    await expect(runCheck({ kit, Root: HtmlRoot, narrowTable }, part, check)).rejects.toThrow(
      complaint,
    );
  });
});
