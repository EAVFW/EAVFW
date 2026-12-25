import { userEvent } from 'vitest/browser';
import { cleanup, render } from 'vitest-browser-react';
import { classicPreset } from '@eavfw/core';
import { KITS, SampleApp } from '@eavfw/showcase/app';
import type { LoadedKit } from '@eavfw/showcase/app';

import {
  byName,
  click,
  fill,
  findAll,
  makePressOn,
  need,
  press,
  pressKeys,
  textOf,
} from '../harness/dom';
import { chooseIn, makeFields } from '../harness/fields';
import type { AppSetup, Driver, RunningUi, Steps } from '../harness/Ui';
import {
  findCreate,
  getColumnPanel,
  getCommands,
  getDialog,
  getFieldsIn,
  getListCommands,
  getPicker,
  getRow,
  getScope,
  getViewPicker,
  nameOfTab,
  read,
  SAVE_MENU,
} from './readScreen';

const CHECKBOX = '[type="checkbox"], [role="checkbox"]';

const form = makeFields(
  () => getFieldsIn(getScope()),
  (control) => textOf(document.getElementById(`${control.id}-errors`)),
);

const openColumn = (column: string) =>
  click(`column ${column}`, () => byName(findAll('thead button'), column));

const pressInColumn = (name: string) =>
  click(`button ${name}`, () => byName(findAll('button', getColumnPanel()), name));

const findColumnValue = () =>
  getFieldsIn(getColumnPanel())[0]?.control ?? findAll('[aria-label="Value"]', getColumnPanel())[0];

/** Types the value, chooses it, or turns the switch on when it is `true`. */
async function fillInColumn(value: string) {
  const control = await need('field Value', findColumnValue);
  if (control.matches('select, [role="combobox"]')) await chooseIn('value', () => control, value);
  else if (control.matches('[role="switch"], [type="checkbox"]'))
    await click('value', () => control);
  else await fill('value', () => control, value);
}

/** From the menu beside Save when it is there. */
async function command(name: string) {
  if (name === 'Save and Close') {
    await click('menu of Save', () => byName(getCommands(), SAVE_MENU));
    await click(name, () => byName(findAll('[role="menuitem"]'), name));
  } else await click(`command ${name}`, () => byName(getCommands(), name));
}

const steps: Omit<Steps, 'open'> = {
  ...form.steps,
  back: async () => window.history.back(),
  follow: (text) => click(`link ${text}`, () => byName(findAll('a'), text)),
  chooseArea: (name) => chooseIn('area picker', () => getPicker('Område', document), name),
  command,
  listCommand: (name) => click(`command ${name}`, () => byName(getListCommands(), name)),
  chooseView: (name) => chooseIn('view picker', getViewPicker, name),
  openRow: async (text) => {
    const row = await need(`row ${text}`, () => getRow(text));
    row.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
  },
  selectRow: (text) => click(`row ${text}`, () => getRow(text)?.querySelector(CHECKBOX)),
  nextPage: () => click('next page', () => byName(findAll('button'), 'Next page')),
  sort: async (column, direction) => {
    await openColumn(column);
    await pressInColumn(direction);
    await userEvent.keyboard('{Escape}');
  },
  filter: async (column, operator, value) => {
    await openColumn(column);
    await chooseIn('condition', () => getPicker('Condition', getColumnPanel()), operator);
    if (value) await fillInColumn(value);
    await pressInColumn('Apply');
  },
  clearFilter: async (column) => {
    await openColumn(column);
    await pressInColumn('Clear');
  },
  openTab: (title) =>
    click(`tab ${title}`, () => findAll('[role="tab"]').find((tab) => nameOfTab(tab) === title)),
  openStep: (title) =>
    click(`step ${title}`, () =>
      findAll('ol button').find((step) => textOf(step).startsWith(title)),
    ),
  chooseOfKind: async (label, kind, option) => {
    await chooseIn(`kind of ${label}`, () => getPicker(`${label}: type`, getScope()), kind);
    await form.steps.choose(label, option);
  },
  chooseForm: (name) => chooseIn('form picker', () => getPicker('Formular', getScope()), name),
  createFor: async (label) => {
    await form.steps.openChoices(label);
    await click('New', findCreate);
  },
  press,
  pressOn: makePressOn('main li'),
  keys: pressKeys,
  answer: (button) =>
    click(`button ${button}`, () => byName(findAll('button', getDialog()), button)),
};

function start(setup: AppSetup, loaded: LoadedKit): RunningUi {
  const open = async (place: string) => {
    await cleanup();
    window.history.pushState(null, '', `#/${place}`);
    await render(
      <SampleApp
        loaded={loaded}
        preset={classicPreset}
        theme="light"
        manifest={setup.manifest}
        appName="Workshop"
        logo={null}
        roles={setup.roles}
        extensions={setup.extensions}
      />,
    );
  };
  return { steps: { ...steps, open }, read: { ...read, ...form.read } };
}

/** The new UI in one of its kits, with the habits of apps built on `@eavfw/apps`. */
export function makeNewUi(key: 'fluent' | 'shadcn'): Driver {
  let loaded: LoadedKit | undefined;
  return {
    key,
    load: async () => {
      loaded = await KITS.find((kit) => kit.key === key)?.load();
    },
    start: (setup) => {
      if (!loaded) throw new Error('Load the kit first');
      return start(setup, loaded);
    },
  };
}
