import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ManifestDefinition } from '@eavfw/manifest';

import { EntityModel } from '../model/EntityModel';
import { danishModel } from '../model/testManifest';
import { isSameValue, mapServerErrors, saveRecord } from './saveRecord';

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

  it('reports other failures and lost connections', async () => {
    respond(500, '<html>');
    expect(await saveRecord(request)).toMatchObject({ errors: { general: ['HTTP 500'] } });
    vi.mocked(fetch).mockRejectedValue(new Error('offline'));
    expect(await saveRecord(request)).toMatchObject({ errors: { general: ['offline'] } });
  });
});

describe('isSameValue', () => {
  it('treats empty values alike but keeps false and 0', () => {
    expect(isSameValue('', null)).toBe(true);
    expect(isSameValue(false, null)).toBe(false);
    expect(isSameValue(0, undefined)).toBe(false);
  });
});

describe('mapServerErrors', () => {
  it('translates and attaches errors to their field', () => {
    const errors = mapServerErrors(danishModel, 'permission', [
      { Code: 'err-max', ErrorArgs: [5], AttributeSchemaName: 'Name' },
      { Error: 'No access' },
    ]);
    expect(errors).toEqual({ fields: { name: ['Højst 5 tegn'] }, general: ['No access'] });
  });
});
