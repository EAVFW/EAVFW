import { afterEach, expect, it, vi } from 'vitest';

import { danishFailures } from '../words/failureWords';
import { runWorkflow } from './runWorkflow';

const ask = {
  workflow: 'Send',
  trigger: 'Manual',
  payload: { a: 1 },
  baseUrl: '/api',
  interval: 1,
};

/** Answers in turn, and keeps the addresses. */
function serve(...answers: { status?: number; body?: object }[]): string[] {
  const asked: string[] = [];
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
    asked.push(`${init?.method ?? 'GET'} ${url}`);
    const { status = 200, body = {} } = answers[asked.length - 1];
    return new Response(JSON.stringify(body), { status });
  });
  return asked;
}

afterEach(() => vi.unstubAllGlobals());

it('waits until the server is done, and gives what it says', async () => {
  const actions = { show: { type: 'UpdateWizardContext', body: { values: { name: 'New' } } } };
  const asked = serve(
    { body: { id: 'r1' } },
    { body: { completed: false } },
    { body: { completed: true } },
    { body: { status: 'Succeded', body: { b: 2 }, actions } },
  );
  expect(await runWorkflow(ask)).toEqual({ ok: true, body: { b: 2 }, actions });
  expect(asked).toEqual([
    'POST /api/workflows/Send/runs',
    'GET /api/workflows/Send/runs/r1/status',
    'GET /api/workflows/Send/runs/r1/status',
    'GET /api/workflows/Send/runs/r1',
  ]);
});

it('sends nothing but the input when there is one', async () => {
  const sent = vi.fn(async () => new Response('', { status: 500 }));
  vi.stubGlobal('fetch', sent);
  await runWorkflow({ ...ask, input: { name: 'March' } });
  const body = JSON.stringify({ name: 'March' });
  expect(sent).toHaveBeenCalledWith('/api/workflows/Send/runs', expect.objectContaining({ body }));
});

it('starts it for a record', async () => {
  const asked = serve(
    { body: { id: 'r1' } },
    { body: { completed: true } },
    { body: { status: 'Failed', failedReason: 'No address' } },
  );
  const result = await runWorkflow({ ...ask, record: { collection: 'Tasks', id: 't1' } });
  expect(result).toEqual({ ok: false, reason: 'No address' });
  expect(asked[0]).toBe('POST /api/entities/Tasks/records/t1/workflows/Send/runs');
});

it('gives up on one that never ends, and stops waiting when told to', async () => {
  const endless = [{ body: { id: 'r1' } }, ...Array(3).fill({ body: { completed: false } })];
  serve(...endless);
  vi.spyOn(Date, 'now').mockReturnValueOnce(0).mockReturnValue(Infinity);
  expect(await runWorkflow({ ...ask, tooSlow: 'Still running' })).toEqual({
    ok: false,
    reason: 'Still running',
  });
  vi.restoreAllMocks();

  const waiter = new AbortController();
  vi.stubGlobal('fetch', async (_: string, { signal }: RequestInit) => {
    signal?.throwIfAborted();
    waiter.abort();
    return new Response('{"id":"r1"}');
  });
  expect(await runWorkflow({ ...ask, signal: waiter.signal })).toMatchObject({ ok: false });
});

it('says so when the server refuses', async () => {
  serve({ status: 500 });
  expect(await runWorkflow(ask)).toEqual({
    ok: false,
    reason: 'The server could not do this. Try again later.',
  });
  serve({ status: 500 });
  expect(await runWorkflow({ ...ask, failures: danishFailures })).toMatchObject({
    reason: danishFailures.broken,
  });
});
