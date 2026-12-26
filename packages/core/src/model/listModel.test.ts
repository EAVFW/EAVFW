import type { EntityDefinition } from '@eavfw/manifest';
import { describe, expect, it } from 'vitest';

import { buildListColumns, buildListQuery, isListHidden, pickView } from './listModel';
import { danishModel, permission, rolePermission } from './testManifest';

describe('buildListQuery', () => {
  it('expands lookups, escapes search text and combines filters', () => {
    const columns = buildListColumns(danishModel, rolePermission);
    const { rows, count } = buildListQuery(danishModel, rolePermission, columns, {
      filter: 'a eq 1 or b eq 2',
      search: "O'Hara & co",
      page: 2,
      pageSize: 10,
    });
    const query = new URLSearchParams(rows);
    expect(query.get('$expand')).toBe('permission($select=name)');
    expect(query.get('$filter')).toBe("(a eq 1 or b eq 2) and (contains(name,'O''Hara & co'))");
    expect(query.get('$skip')).toBe('20');
    expect(new URLSearchParams(count).get('$top')).toBe('0');
  });

  it('finds a record without a name by its whole id, which is not a text on the server', () => {
    const whole = '0f8fad5b-d9cb-469f-a165-70867728950e';
    const nameless = { ...permission, attributes: { Id: permission.attributes.Id } };
    const filterFor = (search: string) => {
      const { rows } = buildListQuery(danishModel, nameless, [], { search, page: 0, pageSize: 10 });
      return new URLSearchParams(rows).get('$filter');
    };
    expect(filterFor(whole)).toBe(`id eq ${whole}`);
    expect(filterFor('0f8f')).toBe('id eq 00000000-0000-0000-0000-000000000000');
  });

  it('lets a page change the query for the rows and their number', () => {
    const columns = buildListColumns(danishModel, rolePermission);
    const { rows, count } = buildListQuery(danishModel, rolePermission, columns, {
      page: 0,
      pageSize: 10,
      refineQuery: (query) => ({ ...query, $filter: 'a eq 1', $orderby: undefined }),
    });
    const read = (query: string) => new URLSearchParams(query).get('$filter');
    expect([read(rows), read(count)]).toEqual(['a eq 1', 'a eq 1']);
  });
});

describe('buildListColumns', () => {
  const keysOf = (entity: EntityDefinition, showSystemColumns: boolean) =>
    buildListColumns(danishModel, entity, { showSystemColumns }).map((column) => column.key);

  it('shows the key and the row version only without a view, and when asked to', () => {
    const editable = ['Name', 'Description', 'Level'];
    expect(keysOf(permission, false)).toEqual(editable);
    expect(keysOf(permission, true)).toEqual([...editable, 'Id', 'Row Version']);
    const withView = { ...permission, views: { All: { columns: { Name: {} } } } };
    expect(keysOf(withView as unknown as EntityDefinition, true)).toEqual(['Name']);
  });

  it("takes a title from the view, then the attribute's in the app's language, then its own", () => {
    const inDanish = { locale: { '1030': { displayName: 'Trin' } }, displayName: 'Step' };
    const columns = { Name: { displayName: 'Titel' }, Level: inDanish, Description: {} };
    const titlesOf = (view: object) =>
      buildListColumns(danishModel, {
        ...permission,
        attributes: {
          ...permission.attributes,
          Area: {
            ...permission.attributes.Name,
            logicalName: 'areacode',
            locale: undefined,
            displayName: 'Area',
          },
        },
        views: { All: { columns: view } },
      } as unknown as EntityDefinition).map((column) => column.label);
    expect(titlesOf(columns)).toEqual(['Titel', 'Trin', 'description']);
    expect(titlesOf({ Name: {}, Area: {} })).toEqual(['Navn', 'Area']);
  });
});

describe('roles', () => {
  const roles = { allowed: ['Admin'] };
  const entity = {
    ...permission,
    views: {
      Closed: { roles, columns: { Name: {} } },
      Open: { columns: { Name: {}, Level: { roles }, Description: { visible: false } } },
    },
  } as unknown as EntityDefinition;
  const [reader, admin] = [{ roles: ['Reader'] }, { roles: ['Admin'] }];

  it('picks a view the user may see', () => {
    expect(pickView(entity, admin)).toBe('Closed');
    expect(pickView(entity, reader)).toBe('Open');
    expect(pickView(entity, reader, 'Closed')).toBe('Open');
    expect(pickView(permission, reader)).toBeNull();
  });

  it('hides the list when every view is closed', () => {
    const closed = { ...entity, views: { Closed: entity.views?.Closed } } as EntityDefinition;
    expect(isListHidden(closed, reader)).toBe(true);
    expect(isListHidden(closed, admin)).toBe(false);
    expect(isListHidden(permission, reader)).toBe(false);
  });

  it('never asks the server for a column the user may not see', () => {
    const columns = buildListColumns(danishModel, entity, { viewName: 'Open', user: reader });
    const { rows } = buildListQuery(danishModel, entity, columns, { page: 0, pageSize: 10 });
    expect(new URLSearchParams(rows).get('$select')).toBe('id,name');
    expect(buildListColumns(danishModel, entity, { viewName: 'Open', user: admin })).toHaveLength(
      2,
    );
  });
});
