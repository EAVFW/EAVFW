import type { ReactNode } from 'react';
import { expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';

import {
  useAppInfo,
  useCommand,
  useConfirm,
  useCurrentRecord,
  useMessages,
  useWorkflow,
} from './hooks';
import { withTask, testAppManifest } from './testAppManifest';
import { button, open, server } from './testPage';

const main = testAppManifest.entities.Task.forms?.Main;
const manifest = withTask({
  forms: {
    Main: { ...main, ribbon: { act: {} } },
  } as (typeof testAppManifest.entities.Task)['forms'],
});

/** Opens a task with one command that does what the hook gives. */
const openWith = (useAction: () => () => unknown, extra: () => ReactNode = () => null) =>
  open('/task/t1', {
    manifest,
    extensions: {
      commands: {
        act: function Act() {
          useCommand({ key: 'act', label: 'Act', onRun: useAction() });
          return <>{extra()}</>;
        },
      },
    },
  });

it('shows a message until it is closed, and only one with the same key', async () => {
  await openWith(() => {
    const { show } = useMessages();
    return () => show({ key: 'a', intent: 'info', title: 'Hello', text: 'How are you?' });
  });
  await button('Act').click();
  await button('Act').click();
  await expect.element(page.getByText('Hello')).toBeVisible();
  await button('Close').click();
  await expect.element(page.getByText('Hello')).not.toBeInTheDocument();
});

it('takes a message with a timeout away again', async () => {
  await openWith(() => {
    const { show } = useMessages();
    return () => show({ key: 'a', intent: 'success', title: 'Sent', timeout: 300 });
  });
  await button('Act').click();
  await expect.element(page.getByText('Sent')).toBeVisible();
  await expect.element(page.getByText('Sent')).not.toBeInTheDocument();
});

it('waits for the answer to a question', async () => {
  const answers = vi.fn();
  await openWith(() => {
    const confirm = useConfirm();
    return async () => answers(await confirm({ title: 'Really?', text: 'It is final.' }));
  });
  const question = page.getByRole('alertdialog', { name: 'Really?' });
  await button('Act').click();
  await question.getByRole('button', { name: 'Yes' }).click();
  await expect.element(question).not.toBeInTheDocument();
  await button('Act').click();
  await question.getByRole('button', { name: 'Cancel' }).click();
  await expect.poll(() => answers.mock.calls).toEqual([[true], [false]]);
});

it('knows from the first render which page it is on', async () => {
  const seen: unknown[] = [];
  await openWith(
    () => vi.fn(),
    () => {
      const { appName, title, entityName, recordId, viewName } = useAppInfo();
      seen.push([appName, title, entityName, recordId, viewName]);
      return null;
    },
  );
  await expect.element(button('Act')).toBeVisible();
  expect(new Set(seen.map(String))).toEqual(new Set(['DefaultApp,Planner,task,t1,']));
});

it('runs a workflow for the record and shows what it changed', async () => {
  let asked = 0;
  server.override = ({ method, url }) => {
    if (!url.pathname.includes('/workflows/')) return undefined;
    if (method === 'POST') {
      server.tables.Tasks[0].name = 'Task 1, sent';
      return { body: { id: 'run 1' } };
    }
    if (url.pathname.endsWith('/status')) return { body: { completed: (asked += 1) > 1 } };
    return { body: { status: 'Succeded', body: {}, actions: {} } };
  };
  await openWith(() => {
    const run = useWorkflow();
    const record = useCurrentRecord();
    return async () => {
      await run('Send', { payload: { copies: 2 }, record: { entityName: 'task', id: 't1' } });
      await record?.reload();
    };
  });
  await button('Act').click();
  await expect.element(page.getByRole('textbox', { name: 'Name' })).toHaveValue('Task 1, sent');
  const [start] = server.sent('POST');
  expect(start.url.pathname).toBe('/api/entities/Tasks/records/t1/workflows/Send/runs');
  expect(start.body).toEqual({ trigger: 'Manual', payload: { copies: 2 } });
});
