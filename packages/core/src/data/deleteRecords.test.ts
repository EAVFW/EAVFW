import { afterEach, expect, it, vi } from 'vitest';

import { danishModel } from '../model/testManifest';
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
    { id: 'b', message: 'HTTP 403' },
    { id: 'c', message: 'No network' },
  ]);
});
