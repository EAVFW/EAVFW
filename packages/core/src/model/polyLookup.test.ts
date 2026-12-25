import type { EntityDefinition, IRecord } from '@eavfw/manifest';
import { describe, expect, it } from 'vitest';

import { polyModel as model, trip, tripField } from '../fields/testPoly';
import { findColumnField } from './columnField';
import { buildColumnFilter, getOperators } from './filterModel';
import { formatValue } from './formatValue';
import { buildListColumns, buildListQuery } from './listModel';
import { getPointBack } from './pointBack';
import { getPointedAt, isStored } from './polyLookup';

const words = { yes: 'Yes', no: 'No' };
const withView = (...keys: string[]) =>
  ({
    ...trip,
    views: { All: { columns: Object.fromEntries(keys.map((key) => [key, {}])) } },
  }) as unknown as EntityDefinition;
const queryOf = (...keys: string[]) => {
  const entity = withView(...keys);
  const { rows } = buildListQuery(model, entity, buildListColumns(model, entity), {
    page: 0,
    pageSize: 10,
  });
  const query = new URLSearchParams(rows);
  return [query.get('$select'), query.get('$expand')];
};

const crew = { id: 'c1', name: 'Night watch' };
const rows: Array<[string, object]> = [
  ['Inline', { crewid: 'c1', crew }],
  ['Between', { betweenid: 'x1', between: { id: 'x1', crewid: 'c1', crew } }],
  ['Split', { tripcrewreferences: [{ id: 'y1', crewid: 'c1', crew }], tripboatreferences: [] }],
];

describe('a polymorphic lookup', () => {
  it.each(rows)('is read the same way however it is kept: %s', (key, row) => {
    const field = tripField(key);
    const record = { id: 't1', ...row } as IRecord;
    expect(formatValue(model, field, record, words)).toBe('Night watch');
    expect(getPointedAt(field, record)).toEqual({ entityName: 'crew', id: 'c1', record: crew });
    expect(getPointedAt(field, { id: 't2' })).toBeNull();
  });

  it('asks for the name of every kind of record', () => {
    expect(queryOf('Name', 'Inline')).toEqual([
      'id,name,boatid,crewid',
      'boat($select=name),crew($select=name)',
    ]);
    expect(queryOf('Between')).toEqual([
      'id',
      'between($select=boatid,crewid;$expand=boat($select=name),crew($select=name))',
    ]);
    expect(queryOf('Split')).toEqual([
      'id',
      'tripboatreferences($select=boatid;$expand=boat($select=name)),' +
        'tripcrewreferences($select=crewid;$expand=crew($select=name))',
    ]);
  });

  it('is filtered by the name of what it points at', () => {
    const filter = (key: string, operator: 'contains' | 'isEmpty') =>
      buildColumnFilter(model, tripField(key), { operator, value: "O'Hara" });
    expect(filter('Inline', 'contains')).toEqual({
      ok: true,
      filter: "contains(boat/name,'O''Hara') or contains(crew/name,'O''Hara')",
    });
    expect(filter('Between', 'isEmpty')).toEqual({
      ok: true,
      filter: 'between/boatid eq null and between/crewid eq null',
    });
    expect(getOperators(tripField('Split'))).toEqual([]);
    expect(isStored(tripField('Split'))).toBe(false);
    expect(isStored(tripField('Between'))).toBe(true);
  });
});

describe('a column through a lookup', () => {
  const boat = { id: 'b1', harbourid: 'h1', harbour: { id: 'h1', name: 'North', city: 'Skagen' } };
  const record = { id: 't1', boatid: 'b1', boat } as unknown as IRecord;

  it('shows a value of the record it points at', () => {
    const field = findColumnField(model, trip, 'Boat/Harbour/City');
    expect(field).toMatchObject({ logicalName: 'boat/harbour/city', label: 'city' });
    expect(field && formatValue(model, field, record, words)).toBe('Skagen');
    expect(findColumnField(model, trip, 'Boat/Nothing')).toBeUndefined();
    expect(findColumnField(model, trip, 'Name/City')).toBeUndefined();
  });

  it('links to the record at the end, and is named after it', () => {
    const field = findColumnField(model, trip, 'Boat/Harbour');
    expect(field?.label).toBe('harbour');
    expect(field && getPointedAt(field, record)).toMatchObject({ entityName: 'harbour', id: 'h1' });
    const settings = { displayName: 'Place' };
    expect(findColumnField(model, trip, 'Boat/Harbour', settings)?.label).toBe('Place');
  });

  it('asks for each record once', () => {
    expect(queryOf('Boat', 'Boat/Harbour', 'Boat/Harbour/City')).toEqual([
      'id,boatid',
      'boat($select=name,harbourid;$expand=harbour($select=name,city))',
    ]);
  });
});

describe('getPointBack', () => {
  const find = (key: string, id: string) => {
    const pointBack = getPointBack(model, model.get('crew'), tripField(key));
    return [pointBack?.getFilter(id), pointBack?.getStartValues(id)];
  };

  it('finds the records that point at one, and starts a new one that does', () => {
    expect(find('Crew', 'c1')).toEqual(['crewid eq c1', { crewid: 'c1' }]);
    expect(find('Inline', 'c1')).toEqual(['crewid eq c1', { crewid: 'c1' }]);
    expect(find('Between', 'c1')).toEqual(['between/crewid eq c1', { betweenid: 'c1' }]);
    expect(find('Split', 'c1')).toEqual([
      'tripcrewreferences/any(ref: ref/crewid eq c1)',
      { splitid: 'crew:c1' },
    ]);
  });
});
