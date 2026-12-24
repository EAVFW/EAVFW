import type { ManifestDefinition } from '@eavfw/manifest';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import { testAppManifest, withEntities } from './testAppManifest';
import { button, dialog, open, PRESETS, server } from './testPage';

const { Project, Task } = testAppManifest.entities;
const place = { tab: 'ONLY', column: 'FIRST', section: 'A' };

const modal = (columns: object, rest: object = {}) => ({
  type: 'Modal',
  layout: { tabs: { ONLY: { title: 'Only', columns: { FIRST: { sections: { A: {} } } } } } },
  columns,
  ...rest,
});

/** Projects have two forms for dialogs, and the lookup on a task names one of them. */
const withDialogForm = (formName: string): ManifestDefinition =>
  withEntities({
    Project: {
      attributes: {
        ...Project.attributes,
        Code: { logicalName: 'code', schemaName: 'Code', displayName: 'Code', type: 'string' },
      },
      forms: {
        ...Project.forms,
        Short: modal({ Name: place }),
        Coded: modal(
          { Name: place, Code: { ...place, visible: '@equals(1, 1)' } },
          { buttons: { save: { text: 'Add project' }, cancel: { text: 'Never mind' } } },
        ),
      },
    },
    Task: {
      attributes: {
        ...Task.attributes,
        'Project Id': {
          ...Task.attributes['Project Id'],
          type: {
            type: 'lookup',
            referenceType: 'Project',
            forms: { [formName]: { type: 'Modal' } },
          },
        },
      },
    },
  });

describe.each(PRESETS)('a new record from a lookup in %s', (_, preset) => {
  const form = dialog('New Project');
  const openForm = async (formName: string) => {
    await open('/task/t1', { preset, manifest: withDialogForm(formName) });
    await page.getByRole('combobox', { name: 'Project Id' }).click();
    await page.getByRole('tabpanel').getByRole('button', { name: 'New' }).click();
    await expect.element(form.getByRole('textbox', { name: 'Name' })).toBeVisible();
  };

  it('uses the form the lookup names, with its own words on the buttons', async () => {
    await openForm('Coded');
    await expect.element(form.getByRole('textbox', { name: 'Code' })).toBeVisible();
    await expect.element(form.getByRole('button', { name: 'Add project' })).toBeVisible();
    await form.getByRole('button', { name: 'Never mind' }).click();
    await expect.element(form).not.toBeInTheDocument();
  });

  it('says what its form asks for and does not get', async () => {
    await openForm('Coded');
    await expect.element(form.getByRole('alert')).toHaveTextContent('Code: visible');
  });

  describe('with something typed', () => {
    const question = page.getByRole('alertdialog');
    const fill = async () => {
      await openForm('Short');
      await form.getByRole('textbox', { name: 'Name' }).fill('Shed');
    };
    const press = (name: string) => question.getByRole('button', { name }).click();

    it.each([
      ['Escape', () => userEvent.keyboard('{Escape}')],
      ['the X', () => form.getByRole('button', { name: 'Close' }).click()],
    ])('asks before it closes on %s', async (_way, close) => {
      await fill();
      await close();
      await press('Stay here');
      await expect.element(question).not.toBeInTheDocument();
      await expect.element(form.getByRole('textbox', { name: 'Name' })).toHaveValue('Shed');
      await close();
      await press('Leave page');
      await expect.element(form).not.toBeInTheDocument();
      await expect
        .element(page.getByRole('combobox', { name: 'Project Id' }))
        .toHaveValue('Garden');
    });

    it('can be kept from the question', async () => {
      await fill();
      await userEvent.keyboard('{Escape}');
      await press('Save and continue');
      await expect.element(form).not.toBeInTheDocument();
      await expect.element(page.getByRole('combobox', { name: 'Project Id' })).toHaveValue('Shed');
    });
  });

  it('closes on Escape when nothing is typed', async () => {
    await openForm('Short');
    await userEvent.keyboard('{Escape}');
    await expect.element(form).not.toBeInTheDocument();
    await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument();
  });

  it('has no tab panel when it has no tabs', async () => {
    await openForm('Short');
    expect(form.getByRole('tabpanel').elements()).toEqual([]);
  });

  it('sends the new record along with the existing one', async () => {
    await openForm('Short');
    await expect.element(form.getByRole('textbox', { name: 'Code' })).not.toBeInTheDocument();
    await expect.element(form.getByRole('alert')).not.toBeInTheDocument();
    await form.getByRole('textbox', { name: 'Name' }).fill('Shed');
    await form.getByRole('button', { name: 'Save' }).click();
    await expect.element(form).not.toBeInTheDocument();
    await button('Save').click();
    await expect
      .poll(() => server.sent('PATCH').map(({ body }) => body))
      .toEqual([{ project: { name: 'Shed' } }]);
    expect(server.sent('POST')).toEqual([]);
  });
});

describe.each(PRESETS)('a new record in a new record in %s', (_, preset) => {
  const lookupTo = (name: string, referenceType: string) => ({
    logicalName: `${name.toLowerCase()}id`,
    schemaName: `${name}Id`,
    displayName: name,
    type: { type: 'lookup', referenceType },
  });
  const manifest = withEntities({
    Person: {
      logicalName: 'person',
      schemaName: 'Person',
      collectionSchemaName: 'Persons',
      displayName: 'Person',
      pluralName: 'Persons',
      attributes: { Name: Project.attributes.Name, Id: Project.attributes.Id },
      forms: { Short: modal({ Name: place }) },
    },
    Project: {
      attributes: { ...Project.attributes, Lead: lookupTo('Lead', 'Person') },
      forms: { Short: modal({ Name: place, Lead: place }) },
    },
  });
  const project = page.getByRole('combobox', { name: 'Project Id' });
  const lead = dialog('New Project').getByRole('combobox', { name: 'Lead' });
  const createFrom = async (title: string, name: string) => {
    await page.getByRole('button', { name: 'New', exact: true }).last().click();
    const form = dialog(title);
    await form.getByRole('textbox', { name: 'Name' }).fill(name);
    return form;
  };

  it.each([
    ['another record', 'a1'],
    ['nothing', null],
  ])('can be replaced by %s', async (_name, leadid) => {
    server.tables.Persons = [{ id: 'a1', name: 'Anna' }];
    await open('/task/new?name=Paint', { preset, manifest });
    await project.click();
    const form = await createFrom('New Project', 'Shed');
    await lead.click();
    const inner = await createFrom('New Person', 'Bo');
    await inner.getByRole('button', { name: 'Save' }).click();
    await expect.element(lead).toHaveValue('Bo');
    await form.getByRole('button', { name: 'Save' }).click();

    await project.click();
    await page.getByRole('button', { name: 'New', exact: true }).last().click();
    await expect.element(lead).toHaveValue('Bo');
    await lead.click();
    if (leadid) await page.getByRole('option', { name: 'Anna' }).click();
    else await form.getByRole('button', { name: 'Clear' }).click();
    await expect.element(lead).toHaveValue(leadid ? 'Anna' : '');
    await form.getByRole('button', { name: 'Save' }).click();
    await button('Save').click();
    await expect
      .poll(() => server.sent('POST')[0]?.body)
      .toEqual({ name: 'Paint', project: { name: 'Shed', leadid } });
  });
});
