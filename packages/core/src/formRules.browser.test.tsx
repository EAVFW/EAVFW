import { expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import { classicPreset } from './preset';
import { testAppManifest, withEntities, withTaskForm } from './testAppManifest';
import { button, dialog, open, server, textbox } from './testPage';

const { Task, Project } = testAppManifest.entities;
const { columns = {}, layout } = Task.forms?.Main ?? {};

const withColumn = (name: string, change: object) =>
  withTaskForm({ columns: { ...columns, [name]: { ...columns[name], ...change } } });

const withAttribute = (name: string, change: object) =>
  withEntities({
    Task: { attributes: { ...Task.attributes, [name]: { ...Task.attributes[name], ...change } } },
  });

const missing = page.getByText('Fill in this field');

it('names a field after the values of the record', async () => {
  const label = "Notes on @{formvalue('name')}";
  await open('/task/t1', { manifest: withColumn('Notes', { label }) });
  await expect.element(textbox('Notes on Task 1')).toBeVisible();
  await textbox('Name').fill('Digging');
  await expect.element(textbox('Notes on Digging')).toBeVisible();
});

it('warns about a value, and saves it all the same', async () => {
  const isValid = "@less(formvalue('hours'), 10)";
  const validation = { long: { type: 'warning', isValid, message: 'That is a long day' } };
  await open('/task/t1', { manifest: withAttribute('Hours', { validation }) });
  await textbox('Hours').fill('12');
  await expect.element(page.getByText('That is a long day')).toBeVisible();
  await button('Save').click();
  await expect.element(page.getByText('Saved', { exact: true })).toBeVisible();
  expect(server.sent('PATCH').map(({ body }) => body)).toEqual([{ hours: 12 }]);
});

it('checks a field once the user has left it, and not before', async () => {
  await open('/task/t1');
  await textbox('Name').fill('');
  await expect.element(textbox('Name')).toHaveValue('');
  expect(missing.query()).toBeNull();
  await userEvent.keyboard('{Tab}');
  await expect.element(missing).toBeVisible();
  await textbox('Name').fill('Dig');
  await expect.element(missing).not.toBeInTheDocument();
});

it('has the help of a record in the language of the app', async () => {
  const Help = {
    ...Project,
    logicalName: 'help',
    collectionSchemaName: 'Helps',
    attributes: { Name: Project.attributes.Name },
  };
  const manifest = {
    ...testAppManifest,
    entities: { ...testAppManifest.entities, Help },
  } as typeof testAppManifest;
  const help = (id: string, locale: string, description: string) =>
    ({ id, name: 'notes', entity: 'task', locale, description }) as never;
  server.tables.Helps = [
    help('h1', '1030', 'Skriv hvad som helst'),
    help('h2', '1033', 'Anything'),
  ];
  await open('/task/t1', { manifest, descriptionEntity: 'help' });
  await button('About Notes').click();
  await expect.element(page.getByText('Anything')).toBeVisible();
  const [request] = server.requests.filter(({ url }) => url.pathname.endsWith('Helps'));
  expect(request.url.searchParams.get('$filter')).toBe("entity eq 'task'");
});

it('has an id of its own for a field that is in two places', async () => {
  const again = { FIRST: { sections: { A: {} } } };
  const tabs = {
    ...layout?.tabs,
    GENERAL: { columns: { ...again, SECOND: { sections: { B: { columns: again } } } } },
  };
  await open('/task/t1', { manifest: withTaskForm({ layout: { tabs } }) });
  await expect.element(textbox('Notes').first()).toBeVisible();
  const ids = [...document.querySelectorAll('textarea')].map(({ id }) => id);
  expect(new Set(ids).size).toBe(2);
  await textbox('Notes').last().fill('Twice');
  await expect.element(textbox('Notes').first()).toHaveValue('Twice');
});

it('checks what the app asks for before a page is saved as well', async () => {
  const extensions = {
    checks: { short: ({ name }: Record<string, unknown>) => (name === 'Dig' ? null : 'Say dig') },
  };
  const manifest = withTaskForm({ scripts: { preSave: { any: 'short' } } });
  await open('/task/t1', { manifest, extensions, preset: classicPreset });
  await textbox('Name').fill('Digging');
  await button('Save').click();
  await expect.element(page.getByText('Say dig')).toBeVisible();
  expect(server.sent('PATCH')).toHaveLength(0);
  await textbox('Name').fill('Dig');
  await button('Save').click();
  await expect.element(page.getByText('Saved', { exact: true })).toBeVisible();
});

it('goes on with what is typed when the user takes another form', async () => {
  const Main = Task.forms?.Main;
  const Short = { ...Main, title: 'Short', columns: { Name: columns.Name } };
  const manifest = withEntities({ Task: { forms: { Main, Short } } });
  await open('/task/t1', { manifest });
  await textbox('Notes').fill('Typed');
  await page.getByRole('combobox', { name: 'Form' }).selectOptions('Short');
  await expect.element(textbox('Notes')).not.toBeInTheDocument();
  await textbox('Name').fill('Dig');
  await button('Save').click();
  await expect.element(page.getByText('Saved', { exact: true })).toBeVisible();
  expect(server.sent('PATCH').map(({ body }) => body)).toEqual([{ name: 'Dig', notes: 'Typed' }]);
  expect(dialog('Unsaved').query()).toBeNull();
});
