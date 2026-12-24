import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';

import { wait } from '../data/timers';
import { makeHold } from '../testHold';
import { withTaskForm, withTaskView } from '../testAppManifest';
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
    expect(started()).toEqual([]);
  });

  it('waits until there is a record to work on', async () => {
    await open('/task/new', { manifest: form });
    await expect.element(button('Send')).toBeDisabled();
  });
});
