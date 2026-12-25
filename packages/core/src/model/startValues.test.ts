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

const scope = { values: {}, user: null, functions: {} };

it('starts with the defaults, and lets the address win', () => {
  const { Name, Level } = permission.attributes;
  const entity = {
    ...permission,
    attributes: { Name: { ...Name, default: 'New' }, Level: { ...Level, default: 1 } },
  } as unknown as EntityDefinition;
  expect(getStartValues(danishModel, entity, { scope })).toEqual({ name: 'New', level: 1 });
  expect(getStartValues(danishModel, entity, { address: { level: '2' }, scope })).toEqual({
    name: 'New',
    level: 2,
  });
});

it('starts with the defaults of the form where the attributes have none', () => {
  const { Name, Level, Description } = permission.attributes;
  const entity = {
    ...permission,
    attributes: { Name: { ...Name, default: 'New' }, Level, Description },
  } as unknown as EntityDefinition;
  const entries = {
    Name: { default: 'Other' },
    Level: { default: '@add(1, 1)' },
    Description: { default: "@formvalue('gone').name" },
  };
  const start = getStartValues(danishModel, entity, { entries, scope });
  expect(start).toEqual({ name: 'New', level: 2 });
});
