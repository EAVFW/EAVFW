/**
 * What a UI kit must draw. Kits import this from `@eavfw/core/kit` and nothing else from the core.
 *
 * - All words arrive as props. A kit adds no text, not even for screen readers.
 * - Callbacks report what the user did. A kit never fetches, routes or reads the manifest.
 * - A kit may keep state nobody else needs (hover, column width, an open menu).
 * - A link is a real <a href>. A plain click calls `onNavigate`/`onOpen`; a modified click is
 *   left to the browser (`isPlainClick`).
 * - `null` means "this does not exist here"; draw nothing for it.
 */
import type { ComponentType, ReactNode } from 'react';

// ---------------------------------------------------------------- shared

/** Icons every kit must be able to draw. */
export type KnownIcon =
  | 'add'
  | 'save'
  | 'saveAndClose'
  | 'delete'
  | 'back'
  | 'close'
  | 'filter'
  | 'entity';

/** Manifest icon names pass through. A kit draws nothing for a name outside its `iconNames`. */
export type IconName = KnownIcon | (string & {});

/** Decided by core from the window, so a kit can be shown narrow in a wide window. */
export type LayoutSize = 'wide' | 'narrow';

/**
 * Value of `data-region` on the outermost element of a part.
 * The only markup the shared tests rely on besides roles and names.
 */
export type KitRegion =
  | 'topbar'
  | 'navigation'
  | 'commands'
  | 'messages'
  | 'progress'
  | 'header'
  | 'content'
  | 'section';

export interface NavigateProps {
  onNavigate: (href: string) => void;
}

// ---------------------------------------------------------------- frame

/**
 * Fills its container and stays mounted from page to page. The regions are kit parts composed by
 * core; the frame decides where they go. Top bar, navigation, commands and messages stay put;
 * header and children scroll together below them.
 */
export interface FrameProps {
  size: LayoutSize;
  topBar: ReactNode;
  navigation: ReactNode;
  commands: ReactNode;
  messages: ReactNode;
  /** Laid over the top edge of the content. Takes no space. */
  progress: ReactNode;
  header: ReactNode;
  /** The children fill the height that is left and scroll themselves, as a list page does. */
  contentFillsHeight: boolean;
  children: ReactNode;
}

export interface UserInfo {
  name: string;
  /** Second line of the badge, e.g. the email. Null when it would repeat the name. */
  detail: string | null;
  /** For the profile box. Null when the server only knows the name in the badge. */
  fullName: string | null;
  roles: string[];
  /** Leaves the app: an ordinary link, not `onNavigate`. */
  signOutHref: string;
}

export interface TopBarProps extends NavigateProps {
  size: LayoutSize;
  title: string;
  titleHref: string;
  /** Null when there is no navigation to toggle. The button has `aria-expanded`. */
  navigationToggle: { label: string; isOpen: boolean; onToggle: () => void } | null;
  /** Null when nobody is signed in. */
  user: UserInfo | null;
  texts: {
    titleHint: string;
    openProfile: string;
    profileTitle: string;
    signOut: string;
    close: string;
  };
}

export interface NavigationItem {
  key: string;
  title: string;
  href: string;
  icon: IconName;
  isCurrent: boolean;
}

export interface NavigationGroup {
  key: string;
  title: string;
  items: NavigationItem[];
}

/** When it appears, the current item is scrolled into view. */
export interface NavigationProps extends NavigateProps {
  size: LayoutSize;
  /** Accessible name of the landmark. */
  label: string;
  logo: { src: string; alt: string } | null;
  groups: NavigationGroup[];
  /** Null when the app has a single area. */
  areas: PickerProps | null;
  /** Wide: full or collapsed. Narrow: an overlay that is open or absent. */
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  texts: { expand: string; collapse: string };
}

// ---------------------------------------------------------------- commands

export interface Command {
  key: string;
  label: string;
  icon: IconName | null;
  isDisabled: boolean;
  /** Does not run while busy, and says so with `aria-busy`. */
  isBusy: boolean;
  onRun: () => void;
  /** Extra choices. The command itself still runs `onRun` (a split button). */
  more: { label: string; commands: Command[] } | null;
}

/**
 * A toolbar with one tab stop and arrow keys. Commands that do not fit move, from the
 * end, into a menu named `texts.overflow`; none may disappear.
 */
export interface CommandBarProps {
  label: string;
  /** Set apart at the start, icon only. */
  back: Command | null;
  commands: Command[];
  texts: { overflow: string };
}

// ---------------------------------------------------------------- page

export interface PageHeaderProps {
  title: string;
  subtitle: string | null;
  /** Keep the h1 for screen readers without drawing it. */
  isTitleHidden: boolean;
  /** Usually Tabs. */
  children?: ReactNode;
}

export interface TabItem {
  key: string;
  title: string;
  /** Said and shown when something inside needs attention; null when nothing does. */
  errorHint: string | null;
  /** Why the tab cannot be opened yet; null when it can. */
  disabledHint: string | null;
}

/** The strip only. Tab ids are `${idBase}-tab-${key}`; core draws `${idBase}-panel`. */
export interface TabsProps {
  idBase: string;
  label: string;
  items: TabItem[];
  selectedKey: string;
  onSelect: (key: string) => void;
}

/**
 * Side by side, sharing the room equally; the space between them may come out of the later ones.
 * Stacked when there is no room. The last card of a column fills it.
 */
export interface ColumnsProps {
  columns: Array<{ key: string; content: ReactNode }>;
}

/** A card. */
export interface SectionProps {
  title: string | null;
  /** Takes the height that is left, and gives it to a Table that does the same. */
  fillsHeight: boolean;
  /** Above the content: a CommandBar, Picker or Search. */
  toolbar: ReactNode;
  children?: ReactNode;
}

/** The only layout part, so core needs no styles. Wraps when a row has no room. */
export interface StackProps {
  direction: 'row' | 'column';
  align: 'start' | 'end' | 'between';
  children: ReactNode;
}

// ---------------------------------------------------------------- feedback

/** In a live region, so it is read out when it appears. */
export interface MessageProps {
  intent: 'info' | 'success' | 'warning' | 'error';
  title: string;
  /** Null when the message must stay. */
  close: { label: string; onClose: () => void } | null;
  children?: ReactNode;
}

/** Takes no space, active or not, so nothing jumps. Core decides how long it shows. */
export interface ProgressProps {
  label: string;
  isActive: boolean;
}

/** Has the role `status` or `progressbar`. */
export interface LoadingProps {
  label: string;
  /** A Table shows its own loading. */
  shape: 'form' | 'inline';
}

/** Modal. Traps focus, returns it on close. Escape always calls `onClose`, and so does the X. */
export interface DialogProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  size: 'small' | 'large';
  /** An alert demands an answer. */
  isAlert: boolean;
  /** Off unless nothing can be lost. */
  closesOnClickOutside?: boolean;
  /** Buttons, main action first. */
  footer: ReactNode;
  /** Null for no X. The main action then has focus from the start. */
  texts: { close: string | null };
  children?: ReactNode;
}

export interface ButtonProps {
  children: ReactNode;
  onClick: () => void;
  intent?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
  /** Does not run while busy, and says so with `aria-busy`. */
  busy?: boolean;
}

// ---------------------------------------------------------------- lists

/** Choose one of a few: view, area, filter operator. Not a record field. */
export interface PickerProps {
  label: string;
  isLabelHidden: boolean;
  options: Array<{ key: string; label: string }>;
  selectedKey: string;
  onSelect: (key: string) => void;
}

export interface SearchProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

export interface TableColumn {
  key: string;
  label: string;
  isNumeric: boolean;
  icon: IconName | null;
  sort: 'ascending' | 'descending' | null;
  /** Said for a filtered column, and shown as an icon; null when not filtered. */
  filterHint: string | null;
}

export interface TableRow {
  id: string;
  /** Names the row for screen readers and its checkbox. */
  label: string;
  href: string;
  cells: Array<{ key: string; content: string; href: string | null }>;
}

/** What the user did to the selection. Core works out the result. */
export type SelectionGesture =
  /**
   * `only`: click on the row. `toggle`: checkbox, Ctrl+click. `range`: Shift with a click or a key
   * that moves, from the anchor to here. `addRange`: Ctrl+Shift+click, a range beside what is
   * selected. `anchor`: a move that leaves the selection alone; the next range starts here. What
   * Space and a plain move mean is the kit's choice (`RowKeyboard`).
   */
  | { kind: 'only' | 'toggle' | 'range' | 'addRange' | 'anchor'; id: string }
  /** `all`: the header's checkbox, Ctrl+A. `clear`: that checkbox when all are chosen, Escape. */
  | { kind: 'all' | 'clear' };

export interface TableSelection {
  selectedIds: string[];
  onGesture: (gesture: SelectionGesture) => void;
  texts: { selectAll: string; selectRow: (rowLabel: string) => string };
}

/** Opens at a column header. Core draws the content with kit parts. */
export interface ColumnPanel {
  openKey: string | null;
  onOpenChange: (columnKey: string | null) => void;
  /** Name of the button that opens it. */
  buttonLabel: (columnLabel: string) => string;
  title: string;
  closeLabel: string;
  content: ReactNode;
}

export interface TableProps extends NavigateProps {
  /** Accessible name of the table. */
  label: string;
  columns: TableColumn[];
  rows: TableRow[];
  /** A click on the header sorts. Null: the header itself does not. */
  onSort: ((columnKey: string) => void) | null;
  /** Opened by its own button when `onSort` is set, otherwise by the header. */
  columnPanel: ColumnPanel | null;
  /** Null when rows cannot be selected. */
  selection: TableSelection | null;
  /**
   * Enter opens the focused row in both modes. With `doubleClick`, one click on a row reports the
   * gesture `only`, or `toggle` or `range` with Ctrl or Shift. `useTableRows` does all of this.
   */
  openOn: 'click' | 'doubleClick';
  onOpen: (id: string) => void;
  isLoading: boolean;
  loadingLabel: string;
  emptyText: string;
  /**
   * Scrolls inside the height it is given, under a header that stays. False: grows.
   * Without room for every column a kit scrolls sideways or leaves out columns from the end, and
   * tells the contract tests which.
   */
  fillsHeight: boolean;
  /** Follows the last row. The kit decides whether it scrolls with the rows. */
  pager: ReactNode;
}

/** An action is null when it is not possible, e.g. `onNext` on the last page. */
export interface PagerProps {
  /** E.g. "1 - 100 of 240 (2 selected)". */
  summary: string;
  /** E.g. "Page 1". */
  current: string;
  onFirst: (() => void) | null;
  onPrevious: (() => void) | null;
  onNext: (() => void) | null;
  texts: { first: string; previous: string; next: string };
}

// ---------------------------------------------------------------- fields

export interface FieldProps<T> {
  /** Unique on the page. Belongs on the element that takes focus. */
  id: string;
  label: string;
  /** Keep the label for screen readers without drawing it. */
  isLabelHidden: boolean;
  /** Help behind an info button. */
  description: { text: string; buttonLabel: string } | null;
  /** Shown in an empty field, e.g. that the value is calculated on save. */
  placeholder: string | null;
  required: boolean;
  readOnly: boolean;
  errors: string[];
  value: T | null;
  onChange: (value: T | null) => void;
}

export interface MultilineFieldProps extends FieldProps<string> {
  rows: number;
}

/** The value is the text as typed. Core reads and checks it. */
export interface NumberFieldProps extends FieldProps<string> {
  /** Only a hint for the keyboard on a phone. */
  integer: boolean;
}

export interface ChoiceOption {
  value: number;
  label: string;
}

export interface ChoiceFieldProps extends FieldProps<number> {
  options: ChoiceOption[];
}

/** The value is `YYYY-MM-DD`, or an ISO date and time when `withTime` is set. */
export interface DateFieldProps extends FieldProps<string> {
  withTime: boolean;
  /** BCP 47, e.g. `da-DK`. Gives a kit the names of months and days through `Intl`. */
  culture: string;
  texts: {
    openCalendar: string;
    closeCalendar: string;
    today: string;
    previousMonth: string;
    nextMonth: string;
    previousYear: string;
    nextYear: string;
  };
}

export interface LookupOption {
  id: string;
  label: string;
}

/**
 * `value` is only an id to compare with. It may stand for a record that is not saved yet and is not
 * among the options, so show `selectedLabel` and never look the name up. Offer to clear it when not null.
 */
export interface LookupFieldProps extends FieldProps<string> {
  selectedLabel: string;
  options: LookupOption[];
  isLoading: boolean;
  isOpen: boolean;
  /** Closing this way, as Escape does, changes nothing. */
  onOpenChange: (isOpen: boolean) => void;
  /** Focus went elsewhere while the list was open. Core closes it and decides what is kept. */
  onLeave: () => void;
  /** What has been typed since the list opened. Null until then: show `selectedLabel`. */
  search: string | null;
  onSearch: (text: string) => void;
  onSelect: (option: LookupOption | null) => void;
  /** Null when the user cannot create a record from here. */
  onCreate: (() => void) | null;
  texts: {
    search: string;
    clear: string;
    empty: string;
    loading: string;
    choose: string;
    create: string;
  };
}

// ---------------------------------------------------------------- the kit

/** Everything the core needs drawn. One object per UI library. */
export interface UiKit {
  name: string;
  /** Every icon name the kit can draw, `KnownIcon` included. Others are reported as gaps. */
  iconNames: readonly IconName[];

  Frame: ComponentType<FrameProps>;
  TopBar: ComponentType<TopBarProps>;
  Navigation: ComponentType<NavigationProps>;
  CommandBar: ComponentType<CommandBarProps>;

  PageHeader: ComponentType<PageHeaderProps>;
  Tabs: ComponentType<TabsProps>;
  Columns: ComponentType<ColumnsProps>;
  Section: ComponentType<SectionProps>;
  Stack: ComponentType<StackProps>;

  Message: ComponentType<MessageProps>;
  Progress: ComponentType<ProgressProps>;
  Loading: ComponentType<LoadingProps>;
  Dialog: ComponentType<DialogProps>;
  Button: ComponentType<ButtonProps>;

  Picker: ComponentType<PickerProps>;
  Search: ComponentType<SearchProps>;
  Table: ComponentType<TableProps>;
  Pager: ComponentType<PagerProps>;

  TextField: ComponentType<FieldProps<string>>;
  MultilineField: ComponentType<MultilineFieldProps>;
  NumberField: ComponentType<NumberFieldProps>;
  BooleanField: ComponentType<FieldProps<boolean>>;
  ChoiceField: ComponentType<ChoiceFieldProps>;
  DateField: ComponentType<DateFieldProps>;
  LookupField: ComponentType<LookupFieldProps>;
}

/** Every member that has a component; fixtures and tests are keyed by this. */
export type KitPart = Exclude<keyof UiKit, 'name' | 'iconNames'>;
