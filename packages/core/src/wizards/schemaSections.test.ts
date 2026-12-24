import { expect, it } from 'vitest';

import { EntityModel } from '../model/EntityModel';
import { testManifest } from '../model/testManifest';
import {
  findSchemaSections,
  getSchemaDefaults,
  toShownValues,
  toStoredValues,
} from './schemaSections';

const inColumn = (sections: object) => ({ columns: { C: { sections } } });
const size = { type: 'string', enum: ['s', 'l'], enumNames: ['Small', 'Large'] };
const steps = {
  WHO: inColumn({
    S: { logicalName: 'sender', schema: { properties: { city: { type: 'string' }, size } } },
  }),
  WHAT: inColumn({
    S: inColumn({ S: { schema: { properties: { parts: { type: 'integer', default: 2 } } } } }),
  }),
};
const sections = findSchemaSections(new EntityModel(testManifest, '1033'), steps);

it('names the fields after the object they are in', () => {
  const names = sections.map(({ fields }) => fields.map(({ logicalName }) => logicalName));
  expect(names).toEqual([['sender/city', 'sender/size'], ['parts']]);
  expect(getSchemaDefaults(sections)).toEqual({ parts: 2 });
});

it('gives workflows the values as the schema describes them', () => {
  const shown = { 'sender/city': 'Aarhus', 'sender/size': 1, parts: 2, note: 'x' };
  expect(toStoredValues(sections, shown)).toEqual({
    sender: { city: 'Aarhus', size: 'l' },
    parts: 2,
    note: 'x',
  });
});

it('shows what a workflow answers, and keeps what no field shows', () => {
  const shown = toShownValues(sections, { sender: { size: 's', id: 7 }, parts: 4 });
  expect(shown).toEqual({ 'sender/size': 0, sender: { id: 7 }, parts: 4 });
  expect(toStoredValues(sections, { ...shown, 'sender/city': 'Ribe' })).toEqual({
    sender: { city: 'Ribe', size: 's', id: 7 },
    parts: 4,
  });
});
