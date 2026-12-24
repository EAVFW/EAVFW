import { expect } from 'vitest';
import { page } from 'vitest/browser';
import type { KitPart } from '@eavfw/core/kit';

import { fixtures } from '../fixtures';
import { commandBar } from './commands';
import * as feedback from './feedback';
import * as fields from './fields';
import * as moreFields from './moreFields';
import { frame, navigation, topBar } from './frame';
import { pager, picker, search } from './lists';
import { lookupField } from './lookup';
import { columns, pageHeader, section, stack, tabs } from './page';
import { expectAccessible, NARROW } from './stage';
import type { Check } from './stage';
import { cards, htmlContent, steps, tiles, toasts } from './steps';
import { table } from './table';

const behaviour: Record<KitPart, Check[]> = {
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
  Message: feedback.message,
  Toasts: toasts,
  Progress: feedback.progress,
  Loading: feedback.loading,
  Dialog: feedback.dialog,
  Button: feedback.buttonChecks,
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
  LookupField: lookupField,
  ChoicesField: moreFields.choicesField,
  TimeField: moreFields.timeField,
  FileField: moreFields.fileField,
  FieldFrame: moreFields.fieldFrame,
};

/** Every fixture can be drawn, is accessible and makes the page no wider. */
const drawChecks = (part: KitPart): Check[] =>
  fixtures[part].map(({ name }) => ({
    name: `draws "${name}"`,
    run: async ({ show }) => {
      if (part === 'Frame' && name.startsWith('Smal')) await page.viewport(...NARROW);
      await show(name);
      expect(
        document.documentElement.scrollWidth,
        'the fixture makes the page wider',
      ).toBeLessThanOrEqual(window.innerWidth);
      await expectAccessible();
    },
  }));

export const parts = Object.keys(behaviour) as KitPart[];

export const checksOf = (part: KitPart): Check[] => [...drawChecks(part), ...behaviour[part]];
