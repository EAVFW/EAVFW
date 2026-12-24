import { useState } from 'react';
import { expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';

import { useCommand } from '../hooks';
import { testAppManifest, withTask } from '../testAppManifest';
import { button, open } from '../testPage';
import { ActionDialog } from './ActionDialog';
import type { ActionDialogProps } from './ActionDialog';

const main = testAppManifest.entities.Task.forms?.Main;
const manifest = withTask({
  forms: {
    Main: { ...main, ribbon: { act: {} } },
  } as (typeof testAppManifest.entities.Task)['forms'],
});

async function openDialog(props: Partial<ActionDialogProps>) {
  function Act() {
    const [isOpen, setIsOpen] = useState(false);
    useCommand({ key: 'act', label: 'Act', onRun: () => setIsOpen(true) });
    return isOpen ? (
      <ActionDialog title="Import" onClose={() => setIsOpen(false)} {...props}>
        Choose a file
      </ActionDialog>
    ) : null;
  }
  await open('/task/t1', { manifest, extensions: { commands: { act: Act } } });
  await button('Act').click();
}

const dialog = page.getByRole('dialog', { name: 'Import' });
const cancel = dialog.getByRole('button', { name: 'Cancel' });
const start = dialog.getByRole('button', { name: 'Start' });

/** Work that goes on until `finish` is called. */
function makeWork() {
  const { promise, resolve } = Promise.withResolvers<void>();
  return { onRun: vi.fn(() => promise), finish: resolve };
}

it('stays while its work runs, and runs it once', async () => {
  const { onRun, finish } = makeWork();
  await openDialog({ action: { label: 'Start', onRun } });
  await start.click();
  await expect.element(cancel).toBeDisabled();
  await start.click({ force: true });
  expect(onRun).toHaveBeenCalledOnce();
  finish();
  await expect.element(cancel).toBeEnabled();
  await cancel.click();
  await expect.element(dialog).not.toBeInTheDocument();
});

it('can be closed while work goes on without it', async () => {
  const { onRun } = makeWork();
  await openDialog({ action: { label: 'Start', onRun }, canCloseWhileBusy: true });
  await start.click();
  await cancel.click();
  await expect.element(dialog).not.toBeInTheDocument();
});

it('has only a way out when there is nothing to do', async () => {
  await openDialog({ cancelLabel: 'Done' });
  await expect.element(page.getByText('Choose a file')).toBeVisible();
  await expect.element(start).not.toBeInTheDocument();
  await dialog.getByRole('button', { name: 'Done' }).click();
  await expect.element(dialog).not.toBeInTheDocument();
});
