import type { EntityDefinition } from '@eavfw/manifest';
import { expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';

import type { Extensions } from '../extensions';
import { useCommand, useCurrentRecord } from '../hooks';
import { testAppManifest, withTask } from '../testAppManifest';
import { button, open, textbox } from '../testPage';

const main = testAppManifest.entities.Task.forms?.Main;
const withForm = (change: object) =>
  withTask({ forms: { Main: { ...main, ...change } } as EntityDefinition['forms'] });

/** Attaches something to the record, which must be saved first. */
function makeAttach(attach: (id: string) => void) {
  function useAttach() {
    const record = useCurrentRecord();
    const run = async () => {
      const saved = await record?.save();
      if (saved?.ok) attach(saved.id);
    };
    useCommand({ key: 'attach', label: 'Attach', onRun: () => void run() });
  }
  return function Attach() {
    useAttach();
    return <p>Attachments</p>;
  };
}

it('is added by a field, and goes on with the id of the record it has just saved', async () => {
  const attach = vi.fn();
  const extensions: Extensions = { controls: { Attach: makeAttach(attach) } };
  const columns = {
    ...main?.columns,
    Notes: { ...main?.columns.Notes, control: 'Attach' },
  };
  await open('/task/new', { extensions, manifest: withForm({ columns }) });
  await textbox('Name').fill('Painting');
  await button('Attach').click();
  await expect.poll(() => attach.mock.calls).toEqual([[expect.any(String)]]);
});

it('is added by a tab of the app', async () => {
  const attach = vi.fn();
  const extensions: Extensions = { panels: { Files: makeAttach(attach) } };
  const layout = { tabs: { FILES: { title: 'Files', control: 'Files' } } };
  await open('/task/t1', { extensions, manifest: withForm({ layout }) });
  await expect.element(page.getByText('Attachments')).toBeVisible();
  await button('Attach').click();
  await expect.poll(() => attach.mock.calls).toEqual([['t1']]);
});
