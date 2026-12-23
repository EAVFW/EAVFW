import { describe, expect, it } from 'vitest';

import { formatValue } from './formatValue';
import { buildListColumns } from './listModel';
import { danishModel, permission, rolePermission } from './testManifest';

describe('formatValue', () => {
  it('formats lookups, choices and empty values', () => {
    const [, , level] = buildListColumns(danishModel, permission);
    const [, lookup] = buildListColumns(danishModel, rolePermission);
    const words = { yes: 'Ja', no: 'Nej' };
    const record = { id: '1', level: 2, permission: { id: '2', name: 'Læs' } };
    expect(formatValue(danishModel, level.field, record, words)).toBe('Høj');
    expect(formatValue(danishModel, lookup.field, record, words)).toBe('Læs');
    expect(formatValue(danishModel, level.field, { id: '1' }, words)).toBe('');
  });
});
