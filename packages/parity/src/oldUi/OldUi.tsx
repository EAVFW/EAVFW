import Router from 'next/router';
import { cleanup, render } from 'vitest-browser-react';
import type { ManifestDefinition } from '@eavfw/manifest';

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
import globals from './globals.css?inline';
import { prepareOldUi } from './prepareOldUi';
import type { OldUiPackages } from './prepareOldUi';
import {
  findCreate,
  getColumnPanel,
  getCommands,
  getDialog,
  getFieldsIn,
  getListCommands,
  getRow,
  getScope,
  getViewPicker,
  read,
} from './readScreen';
import { waitForCommands } from './waitForCommands';

const form = makeFields(
  () => getFieldsIn(getScope()),
  (control) =>
    textOf(control.closest('.fui-Field')?.querySelector('.fui-Field__validationMessage')),
);

const openColumn = (column: string) =>
  click(`column ${column}`, () => byName(findAll('[role="columnheader"]'), column));

const pressInColumn = (name: string) =>
  click(`button ${name}`, () => byName(findAll('button', getColumnPanel()), name));

/** Types the value, chooses it, or turns the switch on when it is `true`. */
async function fillInColumn(value: string) {
  const [, choices] = findAll('.ms-Dropdown', getColumnPanel());
  const [turnOn] = findAll('[role="switch"]', getColumnPanel());
  if (choices) await chooseIn('value', () => choices, value);
  else if (turnOn) await click('value', () => turnOn);
  else await fill('value', () => findAll('input', getColumnPanel())[0], value);
}

async function command(name: string) {
  if (name === 'Save and Close') {
    await click('menu of Save', () => findAll('.ms-CommandBar .ms-Button-menuIcon')[0]);
    await click(name, () => byName(findAll('.ms-ContextualMenu [role="menuitem"]'), name));
  } else await click(`command ${name}`, () => byName(getCommands(), name));
}

const steps: Omit<Steps, 'open'> = {
  ...form.steps,
  back: async () => window.history.back(),
  follow: (text) => click(`link ${text}`, () => byName(findAll('a'), text)),
  chooseArea: (name) => chooseIn('area picker', () => findAll('#AreaSelector')[0], name),
  command,
  listCommand: (name) => click(`command ${name}`, () => byName(getListCommands(), name)),
  chooseView: (name) => chooseIn('view picker', getViewPicker, name),
  openRow: async (text) => {
    const row = await need(`row ${text}`, () => getRow(text));
    row.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
  },
  selectRow: (text) => click(`row ${text}`, () => getRow(text)?.querySelector('[role="checkbox"]')),
  nextPage: () => click('next page', () => findAll('.Footer [data-icon-name="ChevronRight"]')[0]),
  sort: async (column, direction) => {
    await openColumn(column);
    await pressInColumn(direction);
  },
  filter: async (column, operator, value) => {
    await openColumn(column);
    await chooseIn('operator', () => findAll('.ms-Dropdown', getColumnPanel())[0], operator);
    if (value) await fillInColumn(value);
    await pressInColumn('Apply');
  },
  clearFilter: async (column) => {
    await openColumn(column);
    await pressInColumn('Clear');
  },
  /** The label of a checkbox covers it. */
  toggle: (label) =>
    click(`field ${label}`, () =>
      findAll('.fui-Field label').find((element) => textOf(element) === label),
    ),
  openTab: (title) => click(`tab ${title}`, () => byName(findAll('[role="tab"]'), title)),
  openStep: (title) =>
    click(`step ${title}`, () => byName(findAll('[role="tab"]').reverse(), title)),
  chooseOfKind: async (label, kind, option) => {
    const find = (selector: string) => () =>
      findAll('.fui-Field')
        .find((field) => textOf(field.firstElementChild) === label)
        ?.querySelector<HTMLElement>(selector);
    await chooseIn(`kind of ${label}`, find('.ms-Dropdown'), kind);
    await chooseIn(label, find('.fui-Combobox input'), option);
  },
  chooseForm: (name) =>
    chooseIn('form picker', () => findAll('#web-container h3 ~ * .ms-Dropdown')[0], name),
  createFor: async (label) => {
    await form.steps.openChoices(label);
    await click('New', findCreate);
  },
  press,
  pressOn: makePressOn('.fui-Card'),
  keys: pressKeys,
  answer: (button) =>
    click(`button ${button}`, () => {
      const dialog = getDialog();
      return dialog && byName(findAll('button', dialog), button);
    }),
};

/** The address of a place in an app made from the template. */
function toAddress(place: string, { entities }: ManifestDefinition): string {
  const [path, query] = place.split('?');
  const [name, id] = path.split('/');
  const entity = Object.values(entities).find(({ logicalName }) => logicalName === name);
  const values = new URLSearchParams(query);
  const view = values.get('view');
  values.delete('view');
  const area = (entity?.sitemap as { area?: string } | undefined)?.area ?? 'Shop';
  const form = Object.keys(entity?.forms ?? {})[0];
  const parts = [
    `/apps/Workshop/areas/${area}`,
    name && `/entities/${name}`,
    view && `/views/${view}`,
    id && id !== 'new' && `/records/${id}`,
    id && `/forms/${form}`,
  ];
  const search = values.size > 0 ? `?${values}` : '';
  return `${parts.filter(Boolean).join('')}/${search}`;
}

function start({ manifest, inOldUi }: AppSetup, { App, apps }: OldUiPackages): RunningUi {
  inOldUi(apps);
  const open = async (place: string) => {
    await cleanup();
    await Router.push(toAddress(place, manifest));
    await render(
      <>
        <style>{globals}</style>
        <App manifest={manifest} />
      </>,
    );
    await waitForCommands();
  };
  return { steps: { ...steps, open }, read: { ...read, ...form.read } };
}

/** `@eavfw/apps` itself, mounted as an app made from the template does it. */
export function makeOldUi(): Driver {
  let packages: OldUiPackages | undefined;
  return {
    key: 'old',
    load: async () => {
      packages = await prepareOldUi();
    },
    start: (setup) => {
      if (!packages) throw new Error('Load the UI first');
      return start(setup, packages);
    },
  };
}
