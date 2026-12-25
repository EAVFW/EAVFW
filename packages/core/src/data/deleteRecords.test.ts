import { afterEach, expect, it, vi } from 'vitest';

import { danishModel } from '../model/testManifest';
import { danishFailures } from '../words/failureWords';
import { deleteRecords } from './deleteRecords';

afterEach(() => vi.unstubAllGlobals());

it('deletes them all and returns those that failed', async () => {
  const fetch = vi.fn(async (url: string) => {
    if (url.endsWith('b')) return new Response(null, { status: 403 });
    if (url.endsWith('c')) throw new Error('No network');
    return new Response(null, { status: 200 });
  });
  vi.stubGlobal('fetch', fetch);
  const failures = await deleteRecords({
    model: danishModel,
    entityName: 'permission',
    ids: ['a/1', 'b', 'c'],
    baseUrl: '/api',
  });
  expect(fetch.mock.calls[0][0]).toBe('/api/entities/Permissions/records/a%2F1');
  expect(failures).toEqual([
    { id: 'b', message: danishFailures.noAccess },
    { id: 'c', message: danishFailures.noAnswer },
  ]);
});

it("gives the reason in the app's language, or what the status means when there is none", async () => {
  const answers: Record<string, string> = {
    code: '{"errors":[{"Code":"err-max","ErrorArgs":[5],"Error":"Too long"},{"Error":"Is locked"}]}',
    field: '{"errors":[{"Error":"Is in use","AttributeSchemaName":"Name"}]}',
    empty: '{"errors":[]}',
    page: '<html></html>',
    null: 'null',
  };
  const answer = async (url: string) =>
    new Response(answers[url.split('/').at(-1) ?? ''], { status: 409 });
  vi.stubGlobal('fetch', vi.fn(answer));
  const failures = await deleteRecords({
    model: danishModel,
    entityName: 'permission',
    ids: Object.keys(answers),
    baseUrl: '/api',
  });
  expect(failures).toEqual([
    { id: 'code', message: 'Højst 5 tegn, Is locked' },
    { id: 'field', message: 'Is in use' },
    { id: 'empty', message: danishFailures.refused },
    { id: 'page', message: danishFailures.refused },
    { id: 'null', message: danishFailures.refused },
  ]);
});
