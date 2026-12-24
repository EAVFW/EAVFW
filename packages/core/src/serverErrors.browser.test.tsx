import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';

import { button, dialog, open, PRESETS, server, textbox } from './testPage';

const refuse = (AttributeSchemaName: string, EntityCollectionSchemaName: string) => {
  server.override = ({ method }) =>
    method === 'GET'
      ? undefined
      : {
          status: 409,
          body: {
            errors: [{ Error: 'Is taken', AttributeSchemaName, EntityCollectionSchemaName }],
          },
        };
};

describe.each(PRESETS)('errors from the server in %s', (_, preset) => {
  it('marks another open tab and names the field on it', async () => {
    await open('/task/t1', { preset });
    refuse('Budget', 'Tasks');
    await textbox('Name').fill('Renamed');
    await button('Save').click();
    await expect.element(page.getByText('Budget on the tab More: Is taken')).toBeVisible();
    await page.getByRole('tab', { name: 'More - Has errors' }).click();
    await expect.element(textbox('Budget')).toHaveAttribute('aria-invalid', 'true');
    await expect.element(page.getByRole('tabpanel').getByText('Is taken')).toBeVisible();
  });

  it('shows an error in a new record at its lookup, where it can be corrected', async () => {
    await open('/task/new?name=Paint', { preset });
    const lookup = page.getByRole('combobox', { name: 'Project Id' });
    const openForm = async () => {
      await lookup.click();
      await page.getByRole('tabpanel').getByRole('button', { name: 'New' }).click();
    };
    const form = dialog('New Project');
    await openForm();
    await form.getByRole('textbox', { name: 'Name' }).fill('Shed');
    await form.getByRole('button', { name: 'Save' }).click();
    refuse('Name', 'Projects');
    await button('Save').click();
    await expect.element(lookup).toHaveAttribute('aria-invalid', 'true');
    await expect.element(page.getByText('Name: Is taken')).toBeVisible();
    await expect.element(textbox('Name')).not.toHaveAttribute('aria-invalid');

    await openForm();
    await expect.element(form.getByRole('textbox', { name: 'Name' })).toHaveValue('Shed');
    await form.getByRole('textbox', { name: 'Name' }).fill('Barn');
    await form.getByRole('button', { name: 'Save' }).click();
    await expect.element(lookup).toHaveValue('Barn');
    await expect.element(lookup).not.toHaveAttribute('aria-invalid');
  });
});
