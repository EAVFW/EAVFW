import type { IRecord } from '@eavfw/manifest';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { EntityModel } from './EntityModel';
import { formatValue } from './formatValue';
import { buildListColumns } from './listModel';
import { danishModel, permission, rolePermission, testManifest } from './testManifest';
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

  it.each([
    ['1030', 'Ja', 'Nej', '1.234.567', '-1.234,5', '4.3.2026', '4. mar. 2026'],
    ['1033', 'Yes', 'No', '1,234,567', '-1,234.5', '3/4/2026', 'Mar 4, 2026'],
  ])('writes values as the language %s does', (locale, yes, no, integer, decimal, day, moment) => {
    vi.stubEnv('TZ', 'Europe/Copenhagen');
    const model = new EntityModel(testManifest, locale);
    const name = model.field('Name', permission.attributes.Name);
    const show = (kind: FieldKind, value: unknown) =>
      formatValue(model, { ...name, kind }, { id: '1', name: value } as IRecord, { yes, no });
    expect(show('boolean', true)).toBe(yes);
    expect(show('boolean', false)).toBe(no);
    expect(show('integer', 1234567)).toBe(integer);
    expect(show('integer', 0)).toBe('0');
    expect(show('decimal', -1234.5)).toBe(decimal);
    expect(show('date', '2026-03-04')).toBe(day);
    const shown = show('datetime', '2026-03-04T13:05:06Z');
    expect(shown).toContain(moment);
    expect(show('datetime', 'soon')).toBe('soon');
    expect(shown).toMatch(locale === '1030' ? /14[.:]05$/ : /2:05\sPM$/);
  });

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
