import type { AttributeDefinition } from '@eavfw/manifest';
import { expect, it } from 'vitest';

import { danishModel } from '../model/testManifest';
import type { Settings } from '../model/types';
import { findLinkedChanges, isWantedByParent, placeAfterParents } from './linkedFields';

const field = (key: string, settings: Settings = {}, type = 'boolean') =>
  danishModel.field(
    key,
    { logicalName: key.toLowerCase(), type } as unknown as AttributeDefinition,
    settings,
  );
const mail = field('Mail', { radio_group: 'answer' });
const phone = field('Phone', { radio_group: 'answer' });
const other = field('Other', { radio_group: 'something else' });
const plain = field('Plain');
const number = field('Number', { dependant: 'Phone' }, 'string');
const extension = field('Extension', { dependant: 'Number' }, 'string');
const fields = [extension, number, mail, phone, other, plain];

const changes = (key: string, value: unknown) =>
  findLinkedChanges(fields, { field: fields.find((one) => one.key === key) ?? plain, value }).map(
    (change) => [change.field.key, change.value],
  );

it('turns the others of a group off, and empties what depended on them', () => {
  expect(changes('Mail', true)).toEqual([
    ['Phone', false],
    ['Number', null],
    ['Extension', null],
  ]);
  expect(changes('Mail', false)).toEqual([]);
  expect(changes('Plain', true)).toEqual([]);
});

it('empties what depends on a field that is emptied', () => {
  expect(changes('Number', '')).toEqual([['Extension', null]]);
  expect(changes('Number', '12')).toEqual([]);
});

it('comes to an end when two fields depend on each other', () => {
  const a = field('A', { dependant: 'B' });
  const b = field('B', { dependant: 'A' });
  expect(findLinkedChanges([a, b], { field: a, value: null })).toEqual([{ field: b, value: null }]);
  expect(placeAfterParents([a, b])).toEqual([a, b]);
});

it('shows a field that depends on a yes or no while that is yes', () => {
  expect(isWantedByParent(number, fields, {})).toBe(false);
  expect(isWantedByParent(number, fields, { phone: true })).toBe(true);
  expect(isWantedByParent(extension, fields, {})).toBe(true);
  expect(isWantedByParent(plain, fields, {})).toBe(true);
});

it('places a field after the one it depends on', () => {
  const keys = placeAfterParents(fields).map(({ key }) => key);
  expect(keys).toEqual(['Mail', 'Phone', 'Number', 'Extension', 'Other', 'Plain']);
});
