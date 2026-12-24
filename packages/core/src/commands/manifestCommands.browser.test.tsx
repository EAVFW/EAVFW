import type { EntityDefinition } from '@eavfw/manifest';
import { describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';

import { useCommand } from '../hooks';
import { testAppManifest, withTask } from '../testAppManifest';
import { button, open, server, textbox } from '../testPage';

const main = testAppManifest.entities.Task.forms?.Main;
const withForm = (ribbon: object) =>
  withTask({ forms: { Main: { ...main, ribbon } } as EntityDefinition['forms'] });

const finish = {
  text: 'Finish',
  workflow: {
    actions: {
      Store: { type: 'SaveForm', runAfter: { Fill: ['Succeeded'] } },
      Fill: { type: 'UpdateRecord', inputs: { data: { status: 1, notes: 'All done' } } },
    },
  },
};

describe('a command that is written in the manifest alone', () => {
  it('fills in the form and saves it', async () => {
    await open('/task/t1', { manifest: withForm({ Finish: finish }) });
    await button('Finish').click();
    await expect.element(textbox('Notes')).toHaveValue('All done');
    await expect.element(page.getByText('Saved', { exact: true })).toBeVisible();
    expect(server.sent('PATCH').map(({ body }) => body)).toEqual([
      { notes: 'All done', status: 1 },
    ]);
  });

  it('says what is missing when it cannot save', async () => {
    await open('/task/t1', { manifest: withForm({ Finish: finish }) });
    await textbox('Name').fill('');
    await button('Finish').click();
    await expect.element(page.getByText('Fill in this field')).toBeVisible();
    expect(server.sent('PATCH')).toEqual([]);
  });

  it('can be turned off by the values, as one with code can', async () => {
    const disabled = "@equals(formvalue('name'), 'Task 1')";
    function Print() {
      useCommand({ key: 'print', label: 'Print', onRun: vi.fn() });
      return null;
    }
    const manifest = withForm({ Finish: { ...finish, disabled }, Print: { disabled } });
    await open('/task/t1', { manifest, extensions: { commands: { Print } } });
    await expect.element(button('Finish')).toBeDisabled();
    await expect.element(button('Print')).toBeDisabled();
    await textbox('Name').fill('Another');
    await expect.element(button('Finish')).toBeEnabled();
    await expect.element(button('Print')).toBeEnabled();
  });

  it('gives way to the code of the app', async () => {
    const own = vi.fn();
    function Finish() {
      useCommand({ key: 'finish', label: 'Finish it', onRun: own });
      return null;
    }
    const extensions = { commands: { Finish } };
    await open('/task/t1', { manifest: withForm({ Finish: finish }), extensions });
    await button('Finish it').click();
    expect(own).toHaveBeenCalledOnce();
    await expect.element(button('Finish')).not.toBeInTheDocument();
  });

  it('is not shown when it says nothing to do', async () => {
    await open('/task/t1', { manifest: withForm({ Export: { text: 'Export' } }) });
    await expect.element(textbox('Name')).toHaveValue('Task 1');
    await expect.element(button('Export')).not.toBeInTheDocument();
    await expect
      .element(page.getByText('This page uses features that are not supported yet'))
      .toBeVisible();
  });
});
