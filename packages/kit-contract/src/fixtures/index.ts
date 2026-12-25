import type { KitPart } from '@eavfw/core/kit';

import type { Fixture, Fixtures } from '../types';
import { cards } from './cards';
import { commandBar } from './commands';
import { button, dialog, loading, message, progress, toasts } from './feedback';
import * as fields from './fields';
import * as moreFields from './moreFields';
import { frame } from './frame';
import { navigation, topBar } from './frameParts';
import { pager, picker, search, table } from './lists';
import { columns, pageHeader, section, stack, tabs } from './page';
import { htmlContent, steps, tiles } from './steps';

/** Invented data only: a small library. The words are Danish, so an English one stands out. */
export const fixtures: Fixtures = {
  Frame: frame,
  TopBar: topBar,
  Navigation: navigation,
  CommandBar: commandBar,
  PageHeader: pageHeader,
  Tabs: tabs,
  Columns: columns,
  Section: section,
  Stack: stack,
  Steps: steps,
  Tiles: tiles,
  HtmlContent: htmlContent,
  Message: message,
  Toasts: toasts,
  Progress: progress,
  Loading: loading,
  Dialog: dialog,
  Button: button,
  Picker: picker,
  Search: search,
  Table: table,
  Pager: pager,
  Cards: cards,
  TextField: fields.textField,
  MultilineField: fields.multilineField,
  NumberField: fields.numberField,
  BooleanField: fields.booleanField,
  ChoiceField: fields.choiceField,
  DateField: fields.dateField,
  LookupField: fields.lookupField,
  ChoicesField: moreFields.choicesField,
  TimeField: moreFields.timeField,
  FileField: moreFields.fileField,
  FieldFrame: moreFields.fieldFrame,
};

/** Finds a fixture by name, and says so when it is gone. */
export function getFixture(part: KitPart, name: string): Fixture {
  const found = fixtures[part].find((fixture) => fixture.name === name);
  if (!found) throw new Error(`${part} has no fixture named "${name}"`);
  return found;
}
