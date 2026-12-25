import type { IRecord } from '@eavfw/manifest';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import { testAppManifest, withEntities } from './testAppManifest';
import { makeHold } from './testHold';
import { button, dialog, open, PRESETS, server, textbox } from './testPage';

const { Task } = testAppManifest.entities;
const bodies = (method: string) => server.sent(method).map(({ body }) => body);
const saved = page.getByText('Saved', { exact: true });

const meals = { type: 'choices', logicalName: 'meal', options: { Lunch: 0, Dinner: 1, Tea: 2 } };
const mealAttribute = (logicalName: string, type: object) => ({
  logicalName,
  schemaName: logicalName,
  displayName: 'Meals',
  type,
});
const { Main } = Task.forms ?? {};

/** Tasks with several choices, which are rows of their own. */
const withMeals = withEntities({
  Task: {
    attributes: { ...Task.attributes, Meals: mealAttribute('meals', meals) },
    forms: {
      Main: {
        ...Main,
        columns: { ...Main?.columns, Meals: { tab: 'GENERAL', column: 'FIRST', section: 'A' } },
      },
    },
  },
  Meal: {
    logicalName: 'meal',
    schemaName: 'Meal',
    collectionSchemaName: 'Meals',
    displayName: 'Meal',
    pluralName: 'Meals',
    attributes: { Meal: mealAttribute('meal', { ...meals, type: 'choice' }) },
  },
});

type Meal = IRecord & { meal: number };

describe.each(PRESETS)('several choices with the %s preset', (_, preset) => {
  const field = page.getByRole('listbox', { name: 'Meals' });
  const choose = (...names: string[]) => userEvent.selectOptions(field, names);
  const areChosen = (...names: string[]) =>
    expect
      .poll(() =>
        [...field.element().querySelectorAll('option')]
          .filter(({ selected }) => selected)
          .map(({ label }) => label),
      )
      .toEqual(names);

  /** Keeps the rows as the server does. The first save waits to be let go. */
  const serveMeals = () => {
    const { isOver, release } = makeHold();
    server.tables.Meals = [{ id: 'm1', meal: 1 } as Meal];
    server.override = ({ method, body = {} }) => {
      if (method !== 'PATCH') return undefined;
      const save = () => {
        const gone = (body['meals@deleted'] ?? []) as string[];
        const added = (body.meals ?? []) as Meal[];
        const left = server.tables.Meals.filter(({ id }) => !gone.includes(id));
        server.tables.Meals = [...left, ...added.map((row) => ({ ...row, id: `m-${row.meal}` }))];
        return {};
      };
      return (bodies('PATCH').length === 1 ? isOver : Promise.resolve()).then(save);
    };
    return release;
  };

  it('are sent once, also when one more is chosen during the save', async () => {
    const release = serveMeals();
    await open('/task/t1', { preset, manifest: withMeals });
    await areChosen('Dinner');
    await choose('Lunch');
    await button('Save').click();
    await expect.poll(() => bodies('PATCH')).toHaveLength(1);
    await choose('Lunch', 'Tea');
    await areChosen('Lunch', 'Tea');
    release();
    await expect.element(saved).toBeVisible();
    await areChosen('Lunch', 'Tea');

    await button('Save').click();
    await expect.poll(() => bodies('PATCH')).toHaveLength(2);
    await expect.element(button('Save')).toHaveAttribute('aria-disabled', 'true');
    await areChosen('Lunch', 'Tea');
    await choose('Tea');
    await button('Save').click();
    await expect
      .poll(() => bodies('PATCH'))
      .toEqual([
        { meals: [{ meal: 0 }], 'meals@deleted': ['m1'] },
        { meals: [{ meal: 2 }] },
        { meals: [], 'meals@deleted': ['m-0'] },
      ]);
    await areChosen('Tea');
  });

  it('stay as they were sent until the save is over', async () => {
    const release = serveMeals();
    await open('/task/t1', { preset, manifest: withMeals });
    await areChosen('Dinner');
    await choose('Lunch');
    await button('Save').click();
    await expect.poll(() => bodies('PATCH')).toHaveLength(1);
    await choose('Dinner');
    await areChosen('Lunch');
    release();
    await expect.element(saved).toBeVisible();
    await areChosen('Lunch');
    await expect.element(button('Save')).toHaveAttribute('aria-disabled', 'true');
    expect(bodies('PATCH')).toHaveLength(1);
  });
});

describe.each(PRESETS)('a new record in a lookup with the %s preset', (_, preset) => {
  const lookup = page.getByRole('combobox', { name: 'Project Id' });
  const create = dialog('New Project');

  it('cannot be changed from it is sent until its id is known', async () => {
    const save = makeHold();
    const read = makeHold();
    const project = { id: 'p9', name: 'Shed' };
    server.override = ({ method, url }) => {
      if (method === 'PATCH') return save.isOver.then(() => ({}));
      if (bodies('PATCH').length === 0 || !url.pathname.endsWith('/t1')) return undefined;
      const value = { id: 't1', name: 'Task 1', budget: 1, projectid: 'p9', project };
      return read.isOver.then(() => ({ body: { value } }));
    };
    await open('/task/t1', { preset });
    await lookup.click();
    await page.getByRole('tabpanel').getByRole('button', { name: 'New' }).click();
    await create.getByRole('textbox', { name: 'Name' }).fill('Shed');
    await create.getByRole('button', { name: 'Save' }).click();
    await expect.element(lookup).toHaveValue('Shed');
    await expect.element(lookup).not.toHaveAttribute('readonly');

    await button('Save').click();
    await expect.poll(() => bodies('PATCH')).toHaveLength(1);
    await expect.element(lookup).toHaveAttribute('readonly');
    await textbox('Notes').fill('Bring a ladder');
    save.release();
    await expect.element(saved).toBeVisible();
    await expect.element(lookup).toHaveAttribute('readonly');
    await expect.element(lookup).toHaveValue('Shed');

    read.release();
    await expect.element(lookup).not.toHaveAttribute('readonly');
    await expect.element(lookup).toHaveValue('Shed');
    await button('Save').click();
    await expect
      .poll(() => bodies('PATCH'))
      .toEqual([{ project: { name: 'Shed' } }, { notes: 'Bring a ladder' }]);
  });
});
