import type { ComponentType } from 'react';
import Router from 'next/router';
import { cleanup, render } from 'vitest-browser-react';
import type { ManifestDefinition } from '@eavfw/manifest';

import { byName, click, fill, findAll, need, textOf } from '../harness/dom';
import { chooseIn, makeFields } from '../harness/fields';
import type { AppSetup, Driver, RunningUi, Steps } from '../harness/Ui';
import globals from './globals.css?inline';
import { prepareOldUi } from './prepareOldUi';
import {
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

type App = ComponentType<{ manifest: ManifestDefinition }>;

const form = makeFields(
  () => getFieldsIn(getScope()),
  (control) =>
    textOf(control.closest('.fui-Field')?.querySelector('.fui-Field__validationMessage')),
);

const openColumn = (column: string) =>
  click(`column ${column}`, () => byName(findAll('[role="columnheader"]'), column));

const pressInColumn = (name: string) =>
  click(`button ${name}`, () => byName(findAll('button', getColumnPanel()), name));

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
    if (value) await fill('value', () => findAll('input', getColumnPanel())[0], value);
    await pressInColumn('Apply');
  },
  clearFilter: async (column) => {
    await openColumn(column);
    await pressInColumn('Clear');
  },
  openTab: (title) => click(`tab ${title}`, () => byName(findAll('[role="tab"]'), title)),
  answer: (button) =>
    click(`button ${button}`, () => byName(findAll('button', getDialog()), button)),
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

function start({ manifest }: AppSetup, App: App): RunningUi {
  const open = async (place: string) => {
    await cleanup();
    await Router.push(toAddress(place, manifest));
    await render(
      <>
        <style>{globals}</style>
        <App manifest={manifest} />
      </>,
    );
  };
  return { steps: { ...steps, open }, read: { ...read, ...form.read } };
}

/** `@eavfw/apps` itself, mounted as an app made from the template does it. */
export function makeOldUi(): Driver {
  let App: App | undefined;
  return {
    key: 'old',
    load: async () => {
      App = await prepareOldUi();
    },
    start: (setup) => {
      if (!App) throw new Error('Load the UI first');
      return start(setup, App);
    },
  };
}
