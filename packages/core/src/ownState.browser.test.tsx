import { useEffect } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';

import { wait } from './data/timers';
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
        <button onClick={deletion.ask}>{deletion.isDeleting ? 'Deleting' : 'Delete'}</button>
        {deletion.isAsking && (
          <>
            <button onClick={deletion.cancel}>No</button>
            <button
              onClick={() => {
                void deletion.confirm().then(onDone);
                void deletion.confirm().then(onDone);
              }}
            >
              Yes
            </button>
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

    const { isOver, release } = makeHold();
    server.requests = [];
    server.override = (request) =>
      request.method === 'DELETE' ? isOver.then(() => server.answer(request)) : undefined;
    onDone.mockClear();
    await button('Delete').click();
    await button('Yes').click();
    await expect.element(button('Deleting')).toBeVisible();
    await expect.element(page.getByRole('alert')).not.toBeInTheDocument();
    expect(onDone).not.toHaveBeenCalled();
    release();
    await expect.poll(() => onDone.mock.calls).toEqual([[true], [true]]);
    await expect.element(button('Delete')).toBeVisible();
    expect(server.sent('DELETE').map(({ url }) => url.pathname.split('/').pop())).toEqual([
      't1',
      't2',
    ]);
  });
});

describe('useRecordChanges', () => {
  /** @param onDraw - Gets the rows each time they are drawn. */
  function Board({ onDraw }: { onDraw?: (rows: string) => void }) {
    const { records, change, savingIds, failures, dismiss } = useRecordChanges(
      useRecordList({ entityName: 'task' }),
    );
    const rows = records.map(({ name, status }) => `${name}=${status}`).join();
    useEffect(() => onDraw?.(rows));
    return (
      <>
        <output>{rows}</output>
        <p data-testid="saving">{savingIds.join()}</p>
        <button onClick={() => void change('t1', { status: 1 })}>Close</button>
        <button onClick={() => void change('t1', { status: 2 })}>Archive</button>
        <button onClick={() => void change('t2', { status: 1 })}>Close the second</button>
        <button onClick={dismiss}>Dismiss</button>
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

    const { isOver, release } = makeHold();
    server.override = ({ method }) =>
      method === 'PATCH' ? isOver.then(() => ({ status: 500 })) : undefined;
    await button('Close').click();
    await expect.element(page.getByRole('alert')).not.toBeInTheDocument();
    expect(page.getByTestId('saving').element().textContent).toBe('t1');
    release();
    await expect.element(page.getByRole('alert')).toHaveTextContent('t1: The server');
    await button('Dismiss').click();
    await expect.element(page.getByRole('alert')).not.toBeInTheDocument();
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
    await expect.element(page.getByRole('alert')).not.toBeInTheDocument();
  });

  it('shows what is saved without a break when two records are changed one after the other', async () => {
    const first = makeHold();
    const second = makeHold();
    const lists = () => server.requests.filter(({ url }) => url.pathname.endsWith('/Tasks'));
    const drawn: string[] = [];
    server.override = (request) => {
      const { method, url } = request;
      if (method !== 'GET' || !url.pathname.endsWith('/Tasks')) return undefined;
      const hold = [null, first, second][server.sent('PATCH').length];
      return hold?.isOver.then(() => server.answer(request));
    };
    await openOwnUi(<Board onDraw={(rows) => void drawn.push(rows)} />, testAppManifest);
    await expect.element(shown()).toHaveTextContent('Task 1=0,Task 2=0');
    const asked = lists().length;
    await button('Close').click();
    await expect.poll(lists).toHaveLength(2 * asked);
    await button('Close the second').click();
    await expect.poll(lists).toHaveLength(3 * asked);
    first.release();
    await expect.element(page.getByTestId('saving')).toHaveTextContent('t1,t2');
    await wait(50);
    second.release();
    await expect.element(page.getByTestId('saving')).toBeEmptyDOMElement();
    const changes = drawn.filter((rows, at) => rows !== drawn[at - 1]);
    expect(changes.map((rows) => rows.replace(/,Task 3.*/, ''))).toEqual([
      '',
      'Task 1=0,Task 2=0',
      'Task 1=1,Task 2=0',
      'Task 1=1,Task 2=1',
    ]);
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
        <button onClick={() => form.setValues({ name: 'Paint it red' })}>Change more</button>
        <button onClick={unsaved.discard}>Discard</button>
        {unsaved.isAsking && (
          <div role="alertdialog">
            <button onClick={unsaved.stay}>Stay</button>
            <button
              onClick={() => {
                unsaved.leave();
                unsaved.leave();
              }}
            >
              Leave
            </button>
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

  it('asks nothing about changes that no longer matter, until there are others', async () => {
    const { leave, proceed } = await openTask();
    await change();
    leave();
    await expect.element(question()).toBeVisible();
    await button('Discard').click();
    await expect.element(question()).not.toBeInTheDocument();
    expect(proceed).not.toHaveBeenCalled();
    expect(leave()).toBe(false);
    await button('Change more').click();
    await expect.element(shown()).toHaveTextContent('Paint it red');
    expect(leave()).toBe(true);
    await expect.element(question()).toBeVisible();
  });
});
