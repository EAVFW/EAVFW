import { useEffect } from 'react';
import type { PropsWithChildren } from 'react';
import { expect, it } from 'vitest';
import { page } from 'vitest/browser';

import {
  CurrentRecordContext,
  toCurrentRecord,
  useAddedRecords,
  useCurrentRecord,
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

function MyProject({ children }: PropsWithChildren) {
  const { model } = useEav();
  const form = useRecordForm({ entityName: 'project', recordId: 'p1' });
  if (form.isLoading) return null;
  return (
    <CurrentRecordContext.Provider value={toCurrentRecord(model, form)}>
      {children}
      <button onClick={() => void form.save()}>Save</button>
      <p>{form.isSaving ? 'Saving' : 'Ready'}</p>
    </CurrentRecordContext.Provider>
  );
}

it('leaves the rows the record came with, and gives what is added at once', async () => {
  const stored = { id: 't1', name: 'Task 1' };
  Object.assign(server.tables.Projects[0], { tasks: [stored] });
  const answers: unknown[] = [];
  function Add() {
    const added = useAddedRecords('task');
    const record = useCurrentRecord();
    const add = () => {
      added.add({ name: 'Dig' });
      answers.push(record?.getValues().tasks);
    };
    return <button onClick={add}>{`Add to ${JSON.stringify(record?.values.tasks)}`}</button>;
  }
  await openOwnUi(
    <MyProject>
      <Add />
    </MyProject>,
    testAppManifest,
  );
  await button(`Add to ${JSON.stringify([stored])}`).click();
  const both = [stored, { name: 'Dig' }];
  expect(answers).toEqual([both]);
  await expect.element(button(`Add to ${JSON.stringify(both)}`)).toBeVisible();
});

it('lets code that has waited since before a save add a record, and not change a sent one', async () => {
  const { isOver, release } = makeHold();
  const bodies = () => server.sent('PATCH').map(({ body }) => body);
  server.override = ({ method }) => (method === 'PATCH' ? isOver.then(() => ({})) : undefined);
  const drawn: AddedRecords[] = [];
  await openOwnUi(
    <MyProject>
      <MyTasks onDraw={(added) => void drawn.push(added)} />
    </MyProject>,
    testAppManifest,
  );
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
