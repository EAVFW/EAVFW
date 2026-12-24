import { useEffect } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';

import {
  useDelete,
  useMessages,
  useRecordChanges,
  useRecordForm,
  useRecordList,
  useUnsavedChanges,
} from './index';
import type { NavigationAttempt } from './index';
import { testAppManifest } from './testAppManifest';
import { makeHold } from './testHold';
import { openOwnUi } from './testOwnUi';
import { button, server } from './testPage';

const shown = () => page.getByRole('status');

describe('useDelete', () => {
  function Tasks({ onDone }: { onDone: (isGone: boolean) => void }) {
    const list = useRecordList({ entityName: 'task' });
    const deletion = useDelete('task', ['t1', 't2']);
    return (
      <>
        <output>{list.records.map(({ name }) => name).join()}</output>
        <button onClick={deletion.ask}>Delete</button>
        {deletion.isAsking && (
          <>
            <button onClick={deletion.cancel}>No</button>
            <button onClick={() => void deletion.confirm().then(onDone)}>Yes</button>
          </>
        )}
        {deletion.failures.map(({ id, message }) => (
          <p key={id} role="alert">{`${id}: ${message}`}</p>
        ))}
      </>
    );
  }

  it('deletes after the question, fetches the list again, and says what is left and why', async () => {
    const onDone = vi.fn();
    server.override = ({ method, url }) =>
      method === 'DELETE' && url.pathname.endsWith('t2') ? { status: 403 } : undefined;
    await openOwnUi(<Tasks onDone={onDone} />, testAppManifest);
    await button('Delete').click();
    await button('No').click();
    expect(server.sent('DELETE')).toEqual([]);

    await button('Delete').click();
    await button('Yes').click();
    await expect.element(shown()).toHaveTextContent(/^Task 2,Task 3$/);
    await expect
      .element(page.getByRole('alert'))
      .toHaveTextContent('t2: You do not have access to do this.');
    expect(onDone).toHaveBeenLastCalledWith(false);

    server.override = () => undefined;
    await button('Delete').click();
    await button('Yes').click();
    await expect.poll(() => onDone.mock.lastCall).toEqual([true]);
    await expect.element(page.getByRole('alert')).not.toBeInTheDocument();
  });
});

describe('useRecordChanges', () => {
  function Board() {
    const { records, change, savingIds, failures } = useRecordChanges(
      useRecordList({ entityName: 'task' }),
    );
    return (
      <>
        <output>{records.map(({ name, status }) => `${name}=${status}`).join()}</output>
        <p data-testid="saving">{savingIds.join()}</p>
        <button onClick={() => void change('t1', { status: 1 })}>Close</button>
        <button onClick={() => void change('t1', { status: 2 })}>Archive</button>
        {failures.map(({ id, message }) => (
          <p key={id} role="alert">{`${id}: ${message}`}</p>
        ))}
      </>
    );
  }

  it('shows the change at once, and sends nothing else', async () => {
    const { isOver, release } = makeHold();
    server.override = ({ method }) =>
      method === 'PATCH' ? isOver.then(() => ({ status: 200 })) : undefined;
    await openOwnUi(<Board />, testAppManifest);
    await button('Close').click();
    await expect.element(shown()).toHaveTextContent('Task 1=1,Task 2=0');
    await expect.element(page.getByTestId('saving')).toHaveTextContent('t1');
    server.tables.Tasks[0].status = 5;
    release();
    await expect.element(shown()).toHaveTextContent('Task 1=5,Task 2=0');
    await expect.element(page.getByTestId('saving')).toBeEmptyDOMElement();
    expect(server.sent('PATCH').map(({ body }) => body)).toEqual([{ status: 1 }]);
  });

  it('takes it back when the server says no, and says why', async () => {
    const errors = [{ Error: 'Is locked', AttributeSchemaName: 'Status' }];
    server.override = ({ method }) =>
      method === 'PATCH' ? { status: 409, body: { errors } } : undefined;
    await openOwnUi(<Board />, testAppManifest);
    await button('Close').click();
    await expect.element(page.getByRole('alert')).toHaveTextContent('t1: Status: Is locked');
    await expect.element(shown()).toHaveTextContent('Task 1=0,Task 2=0');
  });

  it('sends two changes of a record one after the other, and only takes back the one that failed', async () => {
    const { isOver, release } = makeHold();
    server.override = ({ method, body }) =>
      method === 'PATCH' && body?.status === 1 ? isOver.then(() => ({ status: 500 })) : undefined;
    await openOwnUi(<Board />, testAppManifest);
    await button('Close').click();
    await button('Archive').click();
    await expect.element(shown()).toHaveTextContent('Task 1=2,Task 2=0');
    expect(server.sent('PATCH')).toHaveLength(1);
    release();
    await expect.element(page.getByTestId('saving')).toBeEmptyDOMElement();
    await expect.element(shown()).toHaveTextContent('Task 1=2,Task 2=0');
    expect(server.sent('PATCH').map(({ body }) => body?.status)).toEqual([1, 2]);
  });
});

it('shows a message from an effect once', async () => {
  const onShow = vi.fn();
  function Greeting() {
    const { messages, show } = useMessages();
    useEffect(() => {
      onShow();
      if (onShow.mock.calls.length < 9) show({ key: 'hello', intent: 'info', title: 'Hello' });
    }, [show]);
    return <output>{messages.map(({ title }) => title).join()}</output>;
  }
  await openOwnUi(<Greeting />, testAppManifest);
  await expect.element(shown()).toHaveTextContent('Hello');
  expect(onShow).toHaveBeenCalledOnce();
});

describe('useUnsavedChanges', () => {
  function Task() {
    const form = useRecordForm({ entityName: 'task', recordId: 't1' });
    const unsaved = useUnsavedChanges(form);
    return (
      <>
        <output>{String(form.values.name)}</output>
        <button onClick={() => form.setValues({ name: 'Paint' })}>Change</button>
        <button onClick={unsaved.discard}>Discard</button>
        {unsaved.isAsking && (
          <div role="alertdialog">
            <button onClick={unsaved.stay}>Stay</button>
            <button onClick={unsaved.leave}>Leave</button>
            <button onClick={() => void unsaved.saveAndContinue()}>Save</button>
          </div>
        )}
        {form.errors.general.map((error) => (
          <p key={error} role="alert">
            {error}
          </p>
        ))}
      </>
    );
  }

  /** @returns Tries to leave, and gives whether the page held it, and whether it was left later. */
  async function openTask() {
    const proceed = vi.fn();
    let ask: (attempt: NavigationAttempt) => boolean = () => false;
    const guard = (handler: typeof ask) => {
      ask = handler;
      return () => undefined;
    };
    await openOwnUi(<Task />, testAppManifest, {}, { guard });
    await expect.element(shown()).toHaveTextContent('Task 1');
    return { proceed, leave: () => ask({ url: '#project', proceed }) };
  }
  const question = () => page.getByRole('alertdialog');
  const change = async () => {
    await button('Change').click();
    await expect.element(shown()).toHaveTextContent('Paint');
  };

  it('asks when there is something to lose, and lets the user stay or leave', async () => {
    const { leave, proceed } = await openTask();
    expect(leave()).toBe(false);
    await change();
    expect(leave()).toBe(true);
    await button('Stay').click();
    await expect.element(question()).not.toBeInTheDocument();
    expect(proceed).not.toHaveBeenCalled();
    expect(leave()).toBe(true);
    await button('Leave').click();
    expect(proceed).toHaveBeenCalledOnce();
    expect(server.sent('PATCH')).toEqual([]);
  });

  it('saves and goes on, but not when the save fails', async () => {
    const { leave, proceed } = await openTask();
    await change();
    server.override = ({ method }) => (method === 'PATCH' ? { status: 500 } : undefined);
    leave();
    await button('Save').click();
    await expect.element(page.getByRole('alert')).toHaveTextContent('The server could not do this');
    await expect.element(question()).not.toBeInTheDocument();
    expect(proceed).not.toHaveBeenCalled();
    server.override = () => undefined;
    leave();
    await button('Save').click();
    await expect.poll(() => proceed.mock.calls).toHaveLength(1);
    expect(server.tables.Tasks[0].name).toBe('Paint');
  });

  it('asks nothing about changes that no longer matter', async () => {
    const { leave } = await openTask();
    await change();
    await button('Discard').click();
    expect(leave()).toBe(false);
  });
});
