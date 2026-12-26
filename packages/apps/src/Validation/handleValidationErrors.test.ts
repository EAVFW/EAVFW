import { describe, expect, it } from 'vitest';
import type { ModelDrivenApp } from '../ModelDrivenApp';
import { handleValidationErrors } from './handleValidationErrors';

const app = {
  locale: '1033',
  getLocaleErrorMessage: () => undefined,
  getEntityFromCollectionSchemaName: (key?: string) => {
    if (!key) throw new Error('entityName not provided');
    return { logicalName: 'company' };
  },
  getAttributes: () => ({ Name: { logicalName: 'name', displayName: 'Name', type: 'string' } }),
} as unknown as ModelDrivenApp;

const answer = (...errors: object[]) => new Response(JSON.stringify({ errors }), { status: 409 });

describe('handleValidationErrors', () => {
  it('puts the text at the attribute it is about', async () => {
    const rsp = answer({
      Error: 'Too short',
      EntityCollectionSchemaName: 'Companies',
      AttributeSchemaName: 'name',
    });
    expect(await handleValidationErrors(rsp, app)).toEqual({
      errors: [],
      extraErrors: { Name: { __errors: ['Too short'] } },
    });
  });

  it('gives the text of an error about the whole record', async () => {
    const rsp = answer({ Error: 'Another record already has this value' });
    expect(await handleValidationErrors(rsp, app)).toEqual({
      errors: ['Another record already has this value'],
      extraErrors: {},
    });
  });
});
