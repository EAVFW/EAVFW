import type { IRecord } from '@eavfw/manifest';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { formatValue } from './formatValue';
import { buildListColumns } from './listModel';
import { danishModel, permission, rolePermission } from './testManifest';
import type { FieldKind, FieldModel } from './types';

const WORDS = { yes: 'Ja', no: 'Nej' };

afterEach(() => vi.unstubAllEnvs());

describe('formatValue', () => {
  it.each(['America/Los_Angeles', 'UTC', 'Pacific/Auckland'])(
    'keeps the day of a date without a time in %s',
    (timeZone) => {
      vi.stubEnv('TZ', timeZone);
      expect(Math.sign(new Date(2026, 2, 4).getTimezoneOffset())).toBe(
        { 'America/Los_Angeles': 1, UTC: 0, 'Pacific/Auckland': -1 }[timeZone],
      );
      const field = { ...danishModel.field('Name', permission.attributes.Name), kind: 'date' };
      const show = (value: string) =>
        formatValue(danishModel, field as FieldModel, { id: '1', name: value }, WORDS);
      expect(show('2026-03-04')).toBe('4.3.2026');
      expect(show('2026-03-04T00:00:00')).toBe('4.3.2026');
      expect(show('soon')).toBe('soon');
    },
  );

  it('formats lookups, choices and empty values', () => {
    const [, , level] = buildListColumns(danishModel, permission);
    const [, lookup] = buildListColumns(danishModel, rolePermission);
    const record = { id: '1', level: 2, permission: { id: '2', name: 'Læs' } };
    expect(formatValue(danishModel, level.field, record, WORDS)).toBe('Høj');
    expect(formatValue(danishModel, lookup.field, record, WORDS)).toBe('Læs');
    expect(formatValue(danishModel, level.field, { id: '1' }, WORDS)).toBe('');
  });

  it('writes fixed date and time and leaves the rest as the server sent it', () => {
    const name = danishModel.field('Name', permission.attributes.Name);
    const level = danishModel.field('Level', permission.attributes.Level);
    const fixed = (kind: FieldKind, value: unknown) =>
      formatValue(
        danishModel,
        { ...name, kind },
        { id: '1', name: value } as IRecord,
        WORDS,
        'fixed',
      );
    expect(fixed('datetime', '2026-02-03T04:05:06')).toBe('03-02-2026 04:05:06');
    expect(fixed('datetime', 'soon')).toBe('soon');
    expect(fixed('decimal', 1234.5)).toBe('1234.5');
    expect(fixed('boolean', false)).toBe('false');
    expect(fixed('text', null)).toBe('');
    expect(formatValue(danishModel, level, { id: '1', level: 2 }, WORDS, 'fixed')).toBe('Høj');
  });
});
