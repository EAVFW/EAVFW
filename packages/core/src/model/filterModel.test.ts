import type { ManifestDefinition } from '@eavfw/manifest';
import { describe, expect, it } from 'vitest';

import { polyModel, tripField } from '../fields/testPoly';
import { EntityModel } from './EntityModel';
import { buildColumnFilter, getOperators } from './filterModel';
import type { ColumnFilter, FilterOperator } from './filterModel';
import { danishModel, permission, rolePermission } from './testManifest';
import type { FieldKind, FieldModel } from './types';

const name = danishModel.field('Name', permission.attributes.Name);
const lookup = danishModel.field('Permission', rolePermission.attributes.Permission);
const id = danishModel.field('Id', permission.attributes.Id);
const ofKind = (kind: FieldKind): FieldModel => ({ ...name, logicalName: 'x', kind });
const build = (field: FieldModel, operator: FilterOperator, value: ColumnFilter['value']) =>
  buildColumnFilter(danishModel, field, { operator, value });
const filter = (text: string | null) => ({ ok: true, filter: text });

describe('buildColumnFilter', () => {
  it('compares text, and quotes it', () => {
    expect(build(name, 'contains', "O'Hara")).toEqual(filter("contains(name,'O''Hara')"));
    expect(build(name, 'equals', 'a')).toEqual(filter("name eq 'a'"));
  });

  it('looks for the name behind a lookup, but for an empty lookup in the id', () => {
    expect(build(lookup, 'contains', 'a')).toEqual(filter("contains(permission/name,'a')"));
    expect(build(lookup, 'isEmpty', null)).toEqual(filter('permissionid eq null'));
    expect(build(lookup, 'isNotEmpty', null)).toEqual(filter('permissionid ne null'));
  });

  it('compares numbers, choices and yes/no as what they are', () => {
    expect(build(ofKind('decimal'), 'equals', '1,5')).toEqual(filter('x eq 1.5'));
    expect(build(ofKind('decimal'), 'equals', '1 or 1')).toEqual({
      ok: false,
      reason: 'notANumber',
    });
    expect(build(ofKind('choice'), 'equals', 0)).toEqual(filter('x eq 0'));
    expect(build(ofKind('boolean'), 'equals', true)).toEqual(filter('x eq true'));
    expect(build(ofKind('boolean'), 'equals', false)).toEqual(filter('x eq false'));
  });

  it('compares an id as it is, and only a whole one', () => {
    const whole = '0f8fad5b-d9cb-469f-a165-70867728950e';
    expect(build(id, 'equals', ` ${whole} `)).toEqual(filter(`id eq ${whole}`));
    expect(build(id, 'equals', '0f8fad5b')).toEqual({ ok: false, reason: 'notAnId' });
    expect(build(id, 'equals', ' ')).toEqual(filter(null));
  });

  it('covers the whole day', () => {
    expect(build(ofKind('date'), 'onDay', '2026-02-28')).toEqual(
      filter('x ge 2026-02-28T00:00:00.000Z and x lt 2026-03-01T00:00:00.000Z'),
    );
    const [from, to] = [new Date(2026, 1, 28), new Date(2026, 2, 1)].map((d) => d.toISOString());
    expect(build(ofKind('datetime'), 'onDay', '2026-02-28')).toEqual(
      filter(`x ge ${from} and x lt ${to}`),
    );
    expect(build(ofKind('date'), 'onDay', 'soon')).toEqual(filter(null));
  });

  it('filters nothing without a value', () => {
    expect(build(name, 'contains', null)).toEqual(filter(null));
    expect(build(name, 'equals', '')).toEqual(filter(null));
  });
});

describe('a lookup at records without a name', () => {
  const [Permission, RolePermission] = [permission, rolePermission];
  const model = new EntityModel(
    {
      ...danishModel.manifest,
      entities: {
        RolePermission,
        Permission: { ...Permission, attributes: { Id: Permission.attributes.Id } },
      },
    } as ManifestDefinition,
    '1030',
  );
  const buildFor = (operator: FilterOperator, value: string) =>
    buildColumnFilter(model, lookup, { operator, value });

  it('is compared with a whole id, which is not a text on the server', () => {
    const whole = '0f8fad5b-d9cb-469f-a165-70867728950e';
    expect(buildFor('contains', whole)).toEqual(filter(`permissionid eq ${whole}`));
    expect(buildFor('equals', 'Read')).toEqual({ ok: false, reason: 'notAnId' });
  });
});

it('offers what makes sense for the kind', () => {
  expect(getOperators(ofKind('multiline'))[0]).toBe('contains');
  expect(getOperators(ofKind('choice'))[0]).toBe('equals');
  expect(getOperators(ofKind('date'))).toEqual(['onDay', 'isEmpty', 'isNotEmpty']);
  expect(getOperators(id)).toEqual(['equals', 'isEmpty', 'isNotEmpty']);
  expect(getOperators(ofKind('unsupported'))).toEqual([]);
});

describe('the id of what a lookup points at', () => {
  const crew = '0f8fad5b-d9cb-469f-a165-70867728950e';
  const byId = (field: FieldModel, value: string, model = danishModel) =>
    buildColumnFilter(model, field, { operator: 'equals', value, isId: true });

  it('is compared with the id of the lookup', () => {
    expect(byId(lookup, crew)).toEqual(filter(`permissionid eq ${crew}`));
    expect(byId(lookup, '')).toEqual(filter(null));
  });

  it('is compared with every kind of record a lookup can point at', () => {
    expect(byId(tripField('Inline'), crew, polyModel)).toEqual(
      filter(`boatid eq ${crew} or crewid eq ${crew}`),
    );
    expect(byId(tripField('Between'), crew, polyModel)).toEqual(
      filter(`between/boatid eq ${crew} or between/crewid eq ${crew}`),
    );
  });

  it('is looked for in the rows of a lookup that is kept in another table', () => {
    const [boats, crews] = ['boat', 'crew'].map(
      (name) => `trip${name}references/any(ref: ref/${name}id eq ${crew})`,
    );
    expect(byId(tripField('Split'), crew, polyModel)).toEqual(filter(`${boats} or ${crews}`));
  });

  it('has to be a whole one', () => {
    const no = { ok: false, reason: 'notAnId' };
    expect(byId(lookup, "x' or 1 eq 1")).toEqual(no);
    expect(byId(tripField('Inline'), 'Night watch', polyModel)).toEqual(no);
  });

  it('is only for equals', () => {
    const by = (operator: FilterOperator) =>
      buildColumnFilter(danishModel, lookup, { operator, value: crew, isId: true });
    expect(by('isEmpty')).toEqual(filter('permissionid eq null'));
    expect(by('contains')).toEqual(filter(`contains(permission/name,'${crew}')`));
  });

  it('is a name like any other when nothing is said', () => {
    expect(build(lookup, 'equals', crew)).toEqual(filter(`permission/name eq '${crew}'`));
  });
});
