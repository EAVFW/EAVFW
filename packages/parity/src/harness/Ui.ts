import type { ControlRegistry } from '@eavfw/core';
import type { IRecord, ManifestDefinition } from '@eavfw/manifest';

export type UiKey = 'old' | 'fluent' | 'shadcn';

/** What an app hands to the UI. The same for the old and the new. */
export interface AppSetup {
  manifest: ManifestDefinition;
  tables: Record<string, IRecord[]>;
  roles: string[];
  controls: ControlRegistry;
}

/** What a user can read off the screen, in one form for every UI. */
export interface Screen {
  /** `order`, `order?view=ByName`, `order/o1?tabName=MONEY` or `order/new?customerid=c1`. */
  place: string;
  /** Group, then its items. The current one is marked: `> Orders`. */
  navigation: string[];
  /** Name of the record, then its kind. */
  header: string[];
  /** One that cannot be used is marked: `Save (off)`. */
  commands: string[];
  /** Those above a list inside a form. */
  listCommands: string[];
  /** The chosen one, when there is more than one to choose from. */
  view: string | null;
  columns: string[];
  /** The cells of each row with ` | ` between them. */
  rows: string[];
  /** `1 - 3 of 3 (0 selected)`. */
  pager: string;
  /** The open one is marked: `> General`. One that cannot be opened: `Orders (off)`. */
  tabs: string[];
  /** Label and value. A required field: `Name *`. One that cannot be changed: `text (locked)`. */
  fields: Record<string, string | boolean>;
  /** Errors at the fields, by label. */
  errors: Record<string, string>;
  messages: string[];
  /** The one on top. Buttons with only a drawing are left out. */
  dialog: { title: string; buttons: string[] } | null;
  /** The open list of choices. */
  options: string[];
}

export type Part = keyof Screen;

/** What a user can do. Every step waits for what it needs. */
export interface Steps {
  /** Opens the app at a place, written as `Screen.place`. */
  open: (place: string) => Promise<void>;
  back: () => Promise<void>;
  /** Follows a link by its text: in the navigation, a list or a header. */
  follow: (text: string) => Promise<void>;
  /** Goes to another part of the app, below the navigation. */
  chooseArea: (name: string) => Promise<void>;
  command: (name: string) => Promise<void>;
  listCommand: (name: string) => Promise<void>;
  chooseView: (name: string) => Promise<void>;
  openRow: (text: string) => Promise<void>;
  selectRow: (text: string) => Promise<void>;
  nextPage: () => Promise<void>;
  sort: (column: string, direction: 'A to Z' | 'Z to A') => Promise<void>;
  /** The value of `Empty` and `Not Empty` is left out. */
  filter: (column: string, operator: string, value?: string) => Promise<void>;
  clearFilter: (column: string) => Promise<void>;
  openTab: (title: string) => Promise<void>;
  /** Types in a field, in the open dialog if there is one. */
  fill: (label: string, value: string) => Promise<void>;
  toggle: (label: string) => Promise<void>;
  openChoices: (label: string) => Promise<void>;
  choose: (label: string, option: string) => Promise<void>;
  /** Presses `New` in the choices of a lookup. */
  createFor: (label: string) => Promise<void>;
  /** Presses a button in the open dialog. */
  answer: (button: string) => Promise<void>;
}

export interface RunningUi {
  steps: Steps;
  read: { [P in Part]: () => Screen[P] };
}

/** The only place that knows how a UI is built. */
export interface Driver {
  key: UiKey;
  /** Slow the first time. */
  load: () => Promise<void>;
  start: (setup: AppSetup) => RunningUi;
}
