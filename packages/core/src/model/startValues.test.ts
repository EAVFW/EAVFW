import type { EntityDefinition } from '@eavfw/manifest';
import { expect, it } from 'vitest';

import { getStartValues, readAddressValues } from './startValues';
import { danishModel, permission } from './testManifest';

const read = (query: string) => {
  const params = new URLSearchParams(query);
  return readAddressValues(danishModel, permission, (name) => params.get(name));
};

it('reads attributes from the address and nothing else', () => {
  expect(read('name=A&level=2&tabName=ROLES&id=1&rowversion=2')).toEqual({ name: 'A', level: '2' });
  expect(read('level=high')).toEqual({});
});

it('starts with the defaults, and lets the address win', () => {
  const { Name, Level } = permission.attributes;
  const entity = {
    ...permission,
    attributes: { Name: { ...Name, default: 'New' }, Level: { ...Level, default: 1 } },
  } as unknown as EntityDefinition;
  expect(getStartValues(danishModel, entity, {})).toEqual({ name: 'New', level: 1 });
  expect(getStartValues(danishModel, entity, { level: '2' })).toEqual({ name: 'New', level: 2 });
});
