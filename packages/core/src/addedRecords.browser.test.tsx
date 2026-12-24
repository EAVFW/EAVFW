import { useEffect } from 'react';
import { expect, it } from 'vitest';
import { page } from 'vitest/browser';

import {
  CurrentRecordContext,
  toCurrentRecord,
  useAddedRecords,
  useEav,
  useRecordForm,
} from './index';
import type { AddedRecords } from './index';
import { testAppManifest } from './testAppManifest';
import { makeHold } from './testHold';
import { openOwnUi } from './testOwnUi';
import { button, server } from './testPage';

type Watch = (added: AddedRecords) => void;

function MyTasks({ onDraw }: { onDraw: Watch }) {
  const added = useAddedRecords('task');
  useEffect(() => onDraw(added));
  return <p>{`Added: ${added.records.map(({ name }) => name).join(', ')}.`}</p>;
}

function MyProject({ onDraw }: { onDraw: Watch }) {
  const { model } = useEav();
  const form = useRecordForm({ entityName: 'project', recordId: 'p1' });
  if (form.isLoading) return null;
  return (
    <CurrentRecordContext.Provider value={toCurrentRecord(model, form)}>
      <MyTasks onDraw={onDraw} />
      <button onClick={() => void form.save()}>Save</button>
      <p>{form.isSaving ? 'Saving' : 'Ready'}</p>
    </CurrentRecordContext.Provider>
  );
}

it('lets code that has waited since before a save add a record, and not change a sent one', async () => {
  const { isOver, release } = makeHold();
  const bodies = () => server.sent('PATCH').map(({ body }) => body);
  server.override = ({ method }) => (method === 'PATCH' ? isOver.then(() => ({})) : undefined);
  const drawn: AddedRecords[] = [];
  await openOwnUi(<MyProject onDraw={(added) => void drawn.push(added)} />, testAppManifest);
  await expect.element(page.getByText('Added: .')).toBeVisible();
  drawn.at(-1)?.add({ name: 'Dig' });
  await expect.element(page.getByText('Added: Dig.')).toBeVisible();
  const waiting = drawn.at(-1);

  await button('Save').click();
  await expect.element(page.getByText('Saving')).toBeVisible();
  waiting?.replace(0, { name: 'Dig a hole' });
  waiting?.add({ name: 'Paint' });
  await expect.element(page.getByText('Added: Dig, Paint.')).toBeVisible();
  release();
  await expect.element(page.getByText('Added: Paint.')).toBeVisible();
  await expect.element(page.getByText('Ready')).toBeVisible();
  waiting?.replace(0, { name: 'Dig a hole' });
  waiting?.remove(0);
  waiting?.add({ name: 'Sweep' });
  await expect.element(page.getByText('Added: Paint, Sweep.')).toBeVisible();
  await button('Save').click();
  await expect
    .poll(bodies)
    .toEqual([{ tasks: [{ name: 'Dig' }] }, { tasks: [{ name: 'Paint' }, { name: 'Sweep' }] }]);
});
