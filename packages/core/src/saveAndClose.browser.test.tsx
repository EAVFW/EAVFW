import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';

import { button, isAt, open, PRESETS, server, textbox } from './testPage';

const saveAndClose = async () => {
  await button('More ways to save').click();
  await page.getByRole('menuitem', { name: 'Save and Close' }).click();
};

describe.each(PRESETS)('save and close with the %s preset', (_, preset) => {
  it('stays with the changes when the server says no', async () => {
    server.override = ({ method }) =>
      method === 'PATCH' ? { status: 400, body: { errors: [{ Error: 'Is locked' }] } } : undefined;
    await open('/task', { preset });
    await page.getByRole('link', { name: 'Task 1' }).click();
    await textbox('Name').fill('Renamed');
    await saveAndClose();
    await expect.element(page.getByRole('alert')).toHaveTextContent('Is locked');
    await isAt('/task/t1');
    await expect.element(textbox('Name')).toHaveValue('Renamed');
    await expect.element(button('Save')).not.toHaveAttribute('aria-disabled', 'true');
  });

  it('stays with the changes when something is missing, and asks the server nothing', async () => {
    await open('/task', { preset });
    await page.getByRole('link', { name: 'Task 1' }).click();
    await textbox('Notes').fill('Bring a ladder');
    await textbox('Name').fill('');
    await saveAndClose();
    await expect.element(textbox('Name')).toHaveAttribute('aria-invalid', 'true');
    await isAt('/task/t1');
    await expect.element(textbox('Notes')).toHaveValue('Bring a ladder');
    expect(server.sent('PATCH')).toEqual([]);
  });
});
