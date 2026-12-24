import type { ManifestDefinition } from '@eavfw/manifest';
import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';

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
