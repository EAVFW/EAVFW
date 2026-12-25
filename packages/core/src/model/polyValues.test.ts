import { describe, expect, it } from 'vitest';

import { tripField } from '../fields/testPoly';
import { choosePolyDraft, choosePolyRecord, readPolyLookup } from './polyValues';

const boat = { id: 'b1', name: 'Heron' };
const choose = (key: string, values: object, id: string | null) => {
  const field = tripField(key);
  return choosePolyRecord(field, { ...values }, field.targets[1], id);
};
const draft = (key: string, values: object) => {
  const field = tripField(key);
  return choosePolyDraft(field, { ...values }, field.targets[1], { name: 'New crew' });
};

describe('inline', () => {
  const values = { boatid: 'b1', boat };

  it('points at one record, also when it is of another kind', () => {
    expect(choose('Inline', values, 'c1')).toEqual({ boatid: null, crewid: 'c1' });
    expect(choose('Inline', { crewid: 'c1' }, null)).toEqual({ crewid: null });
  });

  it('saves a new record along', () => {
    const changed = draft('Inline', values);
    expect(changed).toEqual({ boatid: null, crewid: undefined, crew: { name: 'New crew' } });
    expect(readPolyLookup(tripField('Inline'), { ...values, ...changed })).toMatchObject({
      target: { logicalName: 'crewid' },
      id: null,
      draft: { name: 'New crew' },
    });
  });
});

describe('between', () => {
  const values = { betweenid: 'x1', between: { id: 'x1', boatid: 'b1', boat } };

  it('sends the id of the record itself, which says nothing about its kind', () => {
    expect(readPolyLookup(tripField('Between'), values)).toMatchObject({ id: 'b1', record: boat });
    const changed = choose('Between', values, 'c1');
    expect(changed).toEqual({ betweenid: 'c1' });
    const read = readPolyLookup(tripField('Between'), { ...values, ...changed });
    expect(read).toMatchObject({ id: 'c1', target: undefined });
  });

  it('saves a new record along', () => {
    const changed = draft('Between', {});
    expect(changed).toEqual({ betweenid: undefined, between: { crew: { name: 'New crew' } } });
    expect(readPolyLookup(tripField('Between'), changed).draft).toEqual({ name: 'New crew' });
  });
});

describe('split', () => {
  const values = { tripboatreferences: [{ id: 'y1', boatid: 'b1', boat }] };

  it('changes the row, and takes the row of another kind away', () => {
    expect(choose('Split', values, 'c1')).toEqual({
      tripboatreferences: [],
      'tripboatreferences@deleted': ['y1'],
      tripcrewreferences: [{ $type: 'crew', crewid: 'c1' }],
    });
    const field = tripField('Split');
    expect(choosePolyRecord(field, values, field.targets[0], 'b2')).toEqual({
      tripboatreferences: [{ id: 'y1', $type: 'boat', boatid: 'b2' }],
    });
  });

  it('reads the kind and the id a new record was opened with', () => {
    const read = readPolyLookup(tripField('Split'), { splitid: 'crew:c1' });
    expect(read).toMatchObject({ target: { lookupEntity: 'crew' }, id: 'c1' });
    expect(choose('Split', { splitid: 'crew:c1' }, null)).toEqual({ splitid: undefined });
  });
});
