import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ManifestDefinition } from '@eavfw/manifest';

import { EntityModel } from '../model/EntityModel';
import { danishFailures } from '../words/failureWords';
import { saveRecord } from './saveRecord';

const manifest = {
  entities: {
    Permission: {
      logicalName: 'permission',
      schemaName: 'Permission',
      collectionSchemaName: 'Permissions',
      displayName: 'Permission',
      pluralName: 'Permissions',
      attributes: {
        Name: { logicalName: 'name', schemaName: 'Name', displayName: 'Name', type: 'string' },
      },
    },
  },
} as unknown as ManifestDefinition;

const model = new EntityModel(manifest, '1030');
const request = { model, entityName: 'permission', baseUrl: '/api', values: { name: 'A' } };
const respond = (status: number, body: string) =>
  vi.mocked(fetch).mockResolvedValue(new Response(body, { status }));

beforeEach(() => void vi.stubGlobal('fetch', vi.fn()));
afterEach(() => void vi.unstubAllGlobals());

describe('saveRecord', () => {
  it('creates with POST and returns the new id', async () => {
    respond(200, '{"id":"42"}');
    expect(await saveRecord(request)).toEqual({ ok: true, id: '42' });
    const [url, init] = vi.mocked(fetch).mock.calls[0];
    expect(url).toBe('/api/entities/Permissions/records');
    expect(init).toMatchObject({ method: 'POST', body: '{"name":"A"}' });
  });

  it('updates with PATCH and accepts an empty answer', async () => {
    respond(200, '');
    expect(await saveRecord({ ...request, recordId: '7' })).toEqual({ ok: true, id: '7' });
    const [url, init] = vi.mocked(fetch).mock.calls[0];
    expect(url).toBe('/api/entities/Permissions/records/7');
    expect(init?.method).toBe('PATCH');
  });

  it('never reports success without an id', async () => {
    respond(200, '{}');
    expect((await saveRecord(request)).ok).toBe(false);
  });

  it('shows validation errors on the field', async () => {
    respond(409, '{"errors":[{"Error":"Too long","AttributeSchemaName":"Name"}]}');
    expect(await saveRecord(request)).toEqual({
      ok: false,
      errors: { fields: { name: ['Too long'] }, general: [] },
    });
  });

  it.each([
    [401, '', danishFailures.signedOut],
    [403, '', danishFailures.noAccess],
    [404, '', danishFailures.notFound],
    [409, '{"errors":[]}', danishFailures.refused],
    [400, '{"errors":{"Name":["Too long"]}}', danishFailures.refused],
    [400, '{"errors":[null]}', danishFailures.refused],
    [409, '{"errors":[{}]}', danishFailures.unknown],
    [500, '<html>Stack trace</html>', danishFailures.broken],
    [200, '{}', danishFailures.noId],
  ])('says what %i with %s means, and not what was answered', async (status, body, words) => {
    respond(status, body);
    expect(await saveRecord(request)).toMatchObject({ errors: { fields: {}, general: [words] } });
  });

  it('says that the server does not answer', async () => {
    vi.mocked(fetch).mockRejectedValue(new TypeError('Failed to fetch'));
    const errors = { general: [danishFailures.noAnswer] };
    expect(await saveRecord(request)).toMatchObject({ errors });
  });
});
