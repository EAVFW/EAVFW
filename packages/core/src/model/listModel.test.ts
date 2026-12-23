import { describe, expect, it } from 'vitest';

import { buildListColumns, buildListQuery } from './listModel';
import { danishModel, rolePermission } from './testManifest';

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
});
