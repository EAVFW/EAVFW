import type { IRecord } from '@eavfw/manifest';
import { describe, expect, it } from 'vitest';

import { formatValue } from './formatValue';
import { buildListColumns } from './listModel';
import { danishModel, permission, rolePermission } from './testManifest';
import type { FieldKind } from './types';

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

  it('writes fixed date and time and leaves the rest as the server sent it', () => {
    const words = { yes: 'Ja', no: 'Nej' };
    const name = danishModel.field('Name', permission.attributes.Name);
    const level = danishModel.field('Level', permission.attributes.Level);
    const fixed = (kind: FieldKind, value: unknown) =>
      formatValue(
        danishModel,
        { ...name, kind },
        { id: '1', name: value } as IRecord,
        words,
        'fixed',
      );
    expect(fixed('datetime', '2026-02-03T04:05:06')).toBe('03-02-2026 04:05:06');
    expect(fixed('datetime', 'soon')).toBe('soon');
    expect(fixed('decimal', 1234.5)).toBe('1234.5');
    expect(fixed('boolean', false)).toBe('false');
    expect(fixed('text', null)).toBe('');
    expect(formatValue(danishModel, level, { id: '1', level: 2 }, words, 'fixed')).toBe('Høj');
  });
});
