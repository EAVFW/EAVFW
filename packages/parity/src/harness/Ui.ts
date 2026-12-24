import type { Extensions } from '@eavfw/core';
import type { IRecord, ManifestDefinition } from '@eavfw/manifest';

import type { RegisterInOldUi } from '../oldUi/types/registrations';
import type { Workflows } from './workflows';

export type UiKey = 'old' | 'fluent' | 'shadcn';

/** What an app hands to the UI. The same for the old and the new. */
export interface AppSetup {
  manifest: ManifestDefinition;
  tables: Record<string, IRecord[]>;
  roles: string[];
  workflows: Workflows;
  /** What the app adds to the new UI. */
  extensions: Extensions;
  /**
   * The same for the old. Its registrations stay until the page is closed, so names are used once
   * in a file.
   */
  inOldUi: RegisterInOldUi;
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
  /** Those of a wizard, marked as tabs are. */
  steps: string[];
  /** The open one is marked: `> General`. One that cannot be opened: `Orders (off)`. */
  tabs: string[];
  /** The links among the fields of a form. */
  fieldLinks: string[];
  /** Label and value. A required field: `Name *`. One that cannot be changed: `text (locked)`. */
  fields: Record<string, string | boolean>;
  /** Labels of the fields, those beside each other together: `Name City`. */
  fieldLines: string[];
  /** Fields that are clearly narrower than the widest one. */
  narrowFields: string[];
  /** Fields whose control takes the room there is on the page. */
  tallFields: string[];
  /** Whether the open choices of a lookup end with `New`. */
  canCreate: boolean;
  /** The name of what has the focus. */
  focused: string;
  /** What each card says, when a list is shown as cards. */
  cards: string[];
  /** Errors at the fields, by label. */
  errors: Record<string, string>;
  messages: string[];
  /** Whether the line at the top moves. */
  isWorking: boolean;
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
  /** Goes to a step of the open wizard. */
  openStep: (title: string) => Promise<void>;
  /** Types in a field, in the open dialog if there is one. */
  fill: (label: string, value: string) => Promise<void>;
  toggle: (label: string) => Promise<void>;
  openChoices: (label: string) => Promise<void>;
  choose: (label: string, option: string) => Promise<void>;
  /** Chooses the kind of record, for a lookup that can point at several, then the record. */
  chooseOfKind: (label: string, kind: string, option: string) => Promise<void>;
  /** Chooses another form for the record. */
  chooseForm: (name: string) => Promise<void>;
  /** Presses keys where the focus is, e.g. `{ArrowDown}`. */
  keys: (keys: string) => Promise<void>;
  /** Presses `New` in the choices of a lookup. */
  createFor: (label: string) => Promise<void>;
  /** Presses a button on the page or in the open dialog, e.g. one the app has drawn. */
  press: (name: string) => Promise<void>;
  /** Presses a button on the card with this text. */
  pressOn: (card: string, name: string) => Promise<void>;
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
