import { expect, it } from 'vitest';

import { runRule } from '../testRule';

const IMPORT = "import { useRecordList } from '@eavfw/core';\n";
const run = (code: string, manifest?: string | null) =>
  runRule('choice-compared-with-text', IMPORT + code, { manifest });
const list = (filter: string) => `useRecordList({ entityName: 'deal', filter: ${filter} });`;

const says = (name: string, hint: string) =>
  `'${name}' is a choice, and this compares it with a text. A choice is stored as a number. ${hint}`;

it.each([
  [`"stage eq 'Open'"`, 'stage', "Write 'stage eq 0'."],
  [`"stage ne 'offer sent'"`, 'stage', "Write 'stage ne 1'."],
  [`"name eq 'A' and (stage eq 'Won')"`, 'stage', "Write 'stage eq 2'."],
  ["'stage eq Open'", 'stage', "Write 'stage eq 0'."],
  [`"stage in ('Open', 'Won')"`, 'stage', "Write 'stage eq 0 or stage eq 2'."],
  [`"company/kind eq 'Kunde'"`, 'company/kind', "Write 'company/kind eq 1'."],
  [
    `"stage eq 'Closed'"`,
    'stage',
    "The numbers are 0 for 'Open', 1 for 'Offer sent', 2 for 'Won'.",
  ],
  ["`companyid eq ${id} and stage eq 'Open'`", 'stage', "Write 'stage eq 0'."],
])('reports the filter %s', (filter, name, hint) => {
  expect(run(list(filter))).toEqual([says(name, hint)]);
});

it('follows a constant, and looks at the other places with a filter', () => {
  const open = "const OPEN = 'Open';\n";
  expect(run(`${open}${list("`stage eq '${OPEN}'`")}`)).toHaveLength(1);
  expect(run(`useRecordCount({ entityName: 'deal', filter: "stage eq 'Open'" });`)).toHaveLength(1);
  expect(run(`<RecordList entityName="deal" filter="stage eq 'Open'" />;`)).toHaveLength(1);
});

it.each([
  "const list = useRecordList({ entityName: 'deal' }); list.setFilter('Stage', { operator: 'equals', value: 'Won' });",
  "props.list.setFilter('Stage', { operator: 'equals', value: 'Won' });",
  "useRecordList({ entityName: 'deal', start: { filters: { Stage: { operator: 'equals', value: 'Won' } } } });",
])('reports the filter of a column: %s', (code) => {
  expect(run(code)).toEqual([says('Stage', "Write 'value: 2'.")]);
});

it.each([
  "'stage eq 0'",
  "'stage eq null'",
  '`stage eq ${stage}`',
  "`stage eq '${stage}'`",
  `"name eq 'Open'"`,
  `"name eq 'stage eq ''Open'''"`,
  `"company/name eq 'Open'"`,
  `"deals/any(one: one/stage eq 'Open')"`,
  'filter',
])('leaves the filter %s', (filter) => {
  expect(run(list(filter))).toEqual([]);
});

it.each([
  "list.setFilter('Stage', { operator: 'equals', value: 2 });",
  "list.setFilter('Stage', { operator: 'equals', value: '2' });",
  "list.setFilter('Stage', { operator: 'equals', value: stage });",
  "list.setFilter('Stage', null);",
  "list.setFilter('Name', { operator: 'equals', value: 'Won' });",
])('leaves %s', (code) => {
  expect(run(`const list = useRecordList({ entityName: 'deal' }); ${code}`)).toEqual([]);
});

it('says nothing without a manifest', () => {
  expect(run(list(`"stage eq 'Open'"`), '/none.json')).toEqual([]);
});
