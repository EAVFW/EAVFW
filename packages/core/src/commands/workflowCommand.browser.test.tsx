import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';

import { wait } from '../data/timers';
import {
  CurrentRecordContext,
  toCurrentRecord,
  useEav,
  useRecordForm,
  useWorkflowCommand,
} from '../index';
import { makeHold } from '../testHold';
import { testAppManifest, withTaskForm, withTaskView } from '../testAppManifest';
import { openOwnUi } from '../testOwnUi';
import { button, dialog, navigationLink, open, row, server, textbox } from '../testPage';

const Send = { workflow: 'SendTask', text: 'Send', title: 'Send a task' };
const form = withTaskForm({ ribbon: { Send } });
const view = withTaskView({ ribbon: { Send } });

const DONE = { status: 'Succeded', body: {}, actions: {} };

/** The workflow, which gives a task another name. */
const serve = ({ metadata = '' as object | '', hasEnded = true, result = DONE as object } = {}) => {
  server.override = ({ method, url }) => {
    const { pathname } = url;
    if (!pathname.includes('/workflows/')) return undefined;
    if (pathname.endsWith('/metadata')) return { body: metadata };
    if (method === 'POST') {
      server.tables.Tasks[0].name = 'Task 1, sent';
      return { body: { id: 'r1' } };
    }
    return { body: pathname.endsWith('/status') ? { completed: hasEnded } : result };
  };
};

const asksForName = {
  schema: { required: ['name'], properties: { name: { type: 'string', title: 'Title' } } },
};

function SendMine() {
  const send = useWorkflowCommand({ workflow: 'SendTask', title: 'Send a task' });
  return <button onClick={() => void send.open()}>Send mine</button>;
}
function MyTask() {
  const { model } = useEav();
  const form = useRecordForm({ entityName: 'task', recordId: 't1' });
  if (form.isLoading) return null;
  return (
    <CurrentRecordContext.Provider value={toCurrentRecord(model, form)}>
      <SendMine />
    </CurrentRecordContext.Provider>
  );
}

const started = () => server.sent('POST').map(({ url, body }) => [url.pathname, body]);

describe('a command that starts a workflow', () => {
  it('starts it at once when it needs nothing, and shows what it changed', async () => {
    serve();
    await open('/task/t1', { manifest: form });
    await textbox('Notes').fill('Not saved yet');
    await button('Send').click();
    await expect.element(page.getByText('Send a task: done')).toBeVisible();
    await expect.element(textbox('Name')).toHaveValue('Task 1, sent');
    await expect.element(textbox('Notes')).toHaveValue('Not saved yet');
    expect(started()).toEqual([
      [
        '/api/entities/Tasks/records/t1/workflows/SendTask/runs',
        { trigger: 'Manual', payload: { selection: [] } },
      ],
    ]);
  });

  it('works on the record of a form of your own, which is no page core has heard of', async () => {
    serve();
    await openOwnUi(<MyTask />, testAppManifest);
    await button('Send mine').click();
    await expect
      .poll(() => started().map(([path]) => path))
      .toEqual(['/api/entities/Tasks/records/t1/workflows/SendTask/runs']);
  });

  it('asks for what it needs, with the values of the one selected row', async () => {
    serve({ metadata: asksForName });
    await open('/task', { manifest: view });
    await row('Task 1').getByRole('checkbox').click();
    await button('Send').click();
    const title = dialog('Send a task').getByRole('textbox', { name: 'Title' });
    await expect.element(title).toHaveValue('Task 1');
    await title.fill('');
    await button('Start').click();
    await expect.element(page.getByText('Fill in this field')).toBeVisible();
    expect(started()).toEqual([]);

    await title.fill('Mine');
    await button('Start').click();
    await expect.element(dialog('Send a task')).not.toBeInTheDocument();
    await expect.element(row('Task 1, sent')).toBeVisible();
    const input = { name: 'Mine', selection: [{ id: 't1', $type: 'task' }] };
    expect(started()).toEqual([['/api/workflows/SendTask/runs', input]]);
  });

  it('keeps what was filled in when it fails, and says why', async () => {
    const result = { status: 'Failed', failedReason: 'There is no paper' };
    serve({ metadata: asksForName, result });
    await open('/task', { manifest: view });
    await button('Send').click();
    const title = dialog('Send a task').getByRole('textbox', { name: 'Title' });
    await expect.element(title).toHaveValue('');
    await title.fill('Mine');
    await button('Start').click();
    const reason = dialog('Send a task').getByText('There is no paper');
    await expect.element(reason).toBeVisible();
    await expect.element(title).toHaveValue('Mine');
  });

  it('can be left while it runs', async () => {
    serve({ metadata: asksForName, hasEnded: false });
    await open('/task', { manifest: view });
    await button('Send').click();
    await dialog('Send a task').getByRole('textbox', { name: 'Title' }).fill('Mine');
    await button('Start').click();
    await expect.poll(started).toHaveLength(1);
    await button('Cancel').click();
    await expect.element(dialog('Send a task')).not.toBeInTheDocument();
    await expect.element(button('Send')).toBeEnabled();
    await expect.element(page.getByText('Send a task: failed')).not.toBeInTheDocument();
  });

  it('does not start when the page is left before the server has said what it needs', async () => {
    serve({ metadata: {} });
    const answer = server.override;
    const { isOver, release } = makeHold();
    server.override = (request) =>
      request.url.pathname.endsWith('/metadata')
        ? isOver.then(() => answer(request) ?? {})
        : answer(request);
    await open('/task/t1', { manifest: form });
    await button('Send').click();
    const { requests } = server;
    const isAsked = () => requests.some(({ url }) => url.pathname.endsWith('/metadata'));
    await expect.poll(isAsked).toBe(true);
    await navigationLink('Projects').click();
    await expect.element(row('Garden')).toBeVisible();
    release();
    await isOver;
    await wait(100);
    expect(started()).toEqual([]);
    await expect.element(page.getByText('Send a task: failed')).not.toBeInTheDocument();
  });

  it('does not start when the server does not say what it needs', async () => {
    server.override = ({ url }) =>
      url.pathname.endsWith('/metadata') ? { status: 403, body: '' } : undefined;
    await open('/task/t1', { manifest: form });
    await button('Send').click();
    await expect.element(page.getByText('Send a task: failed')).toBeVisible();
    await expect.element(page.getByText('You do not have access to do this.')).toBeVisible();
    expect(started()).toEqual([]);
  });

  it('waits until there is a record to work on', async () => {
    await open('/task/new', { manifest: form });
    await expect.element(button('Send')).toBeDisabled();
  });
});

describe('what a workflow asks for inside a field', () => {
  const text = (title: string) => ({ type: 'string', title });
  const place = {
    type: 'object',
    title: 'Place',
    description: 'Where it is',
    required: ['city'],
    properties: { city: text('City'), floor: { type: 'integer', title: 'Floor' } },
  };
  const items = { type: 'object', required: ['name'], properties: { name: text('Name') } };
  const guests = { type: 'array', title: 'Guests', items };
  const box = dialog('Send a task');
  const inside = (name: string) => box.getByRole('region', { name, exact: true });

  it('is checked and sent as it is drawn: a group and a list', async () => {
    serve({ metadata: { schema: { properties: { place, guests } } } });
    await open('/task/t1', { manifest: form });
    await button('Send').click();
    await inside('Place').getByRole('textbox', { name: 'Floor' }).fill('x');
    await inside('Guests').getByRole('button', { name: 'Add' }).click();
    await box.getByRole('button', { name: 'Start' }).click();
    await expect.element(inside('Place').getByText('Fill in this field')).toBeVisible();
    await expect.element(inside('Place').getByText('Enter a whole number')).toBeVisible();
    await expect.element(inside('Guests 1').getByText('Fill in this field')).toBeVisible();
    expect(started()).toEqual([]);

    await inside('Place').getByRole('textbox', { name: 'Floor' }).fill('2');
    await expect.element(inside('Place').getByText('Fill in this field')).toBeVisible();
    await inside('Place').getByRole('textbox', { name: 'City' }).fill('Aarhus');
    await inside('Guests 1').getByRole('textbox', { name: 'Name' }).fill('Ida');
    await box.getByRole('button', { name: 'Start' }).click();
    await expect.element(box).not.toBeInTheDocument();
    const payload = { place: { city: 'Aarhus', floor: 2 }, guests: [{ name: 'Ida' }] };
    expect(started()[0][1]).toMatchObject({ payload });
  });

  it('stays in its place in a list when another goes away, and the focus stays in the dialog', async () => {
    serve({ metadata: { schema: { properties: { guests } } } });
    await open('/task/t1', { manifest: form });
    await button('Send').click();
    const add = inside('Guests').getByRole('button', { name: 'Add' });
    await add.click();
    await add.click();
    await inside('Guests 1').getByRole('textbox', { name: 'Name' }).fill('Ida');
    await inside('Guests 2').getByRole('textbox', { name: 'Name' }).fill('Bo');
    await inside('Guests 1').getByRole('button', { name: 'Remove' }).click();
    await expect
      .element(inside('Guests 1').getByRole('textbox', { name: 'Name' }))
      .toHaveValue('Bo');
    await expect.element(inside('Guests 2')).not.toBeInTheDocument();
    await expect.element(add).toHaveFocus();
  });
});
