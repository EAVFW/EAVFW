import { expect, it } from 'vitest';

import { runRule } from '../testRule';

const IMPORT = "import { useRecordList } from '@eavfw/core';\n";
const LIST = "const list = useRecordList({ entityName: 'deal' });\n";
const run = (code: string, manifest?: string | null) =>
  runRule('lookup-filter-without-isid', IMPORT + code, { manifest });

it.each([
  "list.setFilter('Company', { operator: 'equals', value: company.id });",
  "list.setFilter('Company', { operator: 'equals', value: chosen });",
  "list.setFilter('Company', { operator: 'equals', value: '0b9ee4a0-2a0d-4bc4-8a3f-111111111111' });",
  "list.setFilter('Company', id ? { operator: 'equals', value: id } : null);",
  "const filter = { operator: 'equals', value: id } as const; list.setFilter('Company', filter);",
  "const { setFilter } = list; setFilter('Company', { operator: 'equals', value: id });",
  "useRecordList({ entityName: 'deal', start: { filters: { Company: { operator: 'equals', value: id } } } });",
])('reports %s', (code) => {
  expect(run(LIST + code)).toEqual([
    'This compares the name of the Company with an id, so it finds nothing. Add isId: true to the filter. If the value is a name after all, write isId: false.',
  ]);
});

it('knows the column of a list from elsewhere', () => {
  const code = "props.list.setFilter('Company', { operator: 'equals', value: chosen });";
  expect(run(code)).toHaveLength(1);
});

it.each([
  "list.setFilter('Company', { operator: 'equals', value: id, isId: true });",
  "list.setFilter('Company', { operator: 'equals', value: chosen, isId: false });",
  "list.setFilter('Company', { operator: 'contains', value: text });",
  "list.setFilter('Company', { operator: 'equals', value: 'Acme' });",
  "list.setFilter('Company', { operator: 'equals', value: company.name });",
  "list.setFilter('Stage', { operator: 'equals', value: stage });",
  "list.setFilter('Company', null);",
  "list.setFilter('Company', { ...filter, operator: 'equals', value: id });",
])('leaves %s', (code) => {
  expect(run(LIST + code)).toEqual([]);
});

it('without a manifest reports only what looks like an id', () => {
  const report = (value: string) =>
    run(`list.setFilter('Company', { operator: 'equals', value: ${value} });`, '/none.json');
  expect(report('company.id')).toEqual([expect.stringContaining('the name of the record')]);
  expect(report('chosen')).toEqual([]);
});
