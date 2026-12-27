import { expect, it } from 'vitest';

import { runRule } from '../testRule';

const IMPORT = "import { useRecordList } from '@eavfw/core';\n";
const LIST = "const list = useRecordList({ entityName: 'deal' });\n";
const FORM = "const form = useRecordForm({ entityName: 'deal', recordId });\n";
const run = (code: string, manifest?: string | null) =>
  runRule('code-names-unknown-field', IMPORT + code, { manifest });

const noField = (name: string, hint: string, effect = 'the value is always empty') =>
  `'deal' has no field with the logical name '${name}' in manifest.g.json, so ${effect}. ${hint} If the field should be there, add it to manifest.json first, and run 'dotnet eavfw generate'.`;

it.each([
  ['list.records.map((record) => record.Stage);', 'Stage', "Write 'stage'."],
  ['list.records.map((deal) => deal.closeDate);', 'closeDate', "Write 'closedate'."],
  ["list.records.map((deal) => deal['Close Date']);", 'Close Date', "Write 'closedate'."],
  ['list.records.filter((a) => a.stage).map((b) => b.stge);', 'stge', "Write 'stage'."],
  ['list.records.map(({ Stage }) => Stage);', 'Stage', "Write 'stage'."],
  ['for (const one of list.records) show(one.Stage);', 'Stage', "Write 'stage'."],
  ['const { records } = list; records[0].Stage;', 'Stage', "Write 'stage'."],
  ['const { records: deals = [] } = list; deals.find(isBig)?.Stage;', 'Stage', "Write 'stage'."],
  ['form.values.Stage;', 'Stage', "Write 'stage'."],
  ["list.toggleSort('Close Date');", 'Close Date', "Write 'closedate'."],
  ['<RecordList entityName="deal" hideColumn="Company" />;', 'Company', "Write 'companyid'."],
  [
    'list.records.map((deal) => deal.revenue);',
    'revenue',
    "There is 'name', 'stage', 'closedate', 'companyid'.",
  ],
])('reports %s', (code, name, hint) => {
  expect(run(LIST + FORM + code)).toEqual([noField(name, hint)]);
});

it.each([
  'form.setValues({ Stage: 1 });',
  "form.setValue('Stage', 1);",
  'const changes = useRecordChanges(list); changes.change(id, { Stage: 1 });',
  "createUrl('deal', { Stage: 1 });",
  "useRecordForm({ entityName: 'deal', defaults: { Stage: 1 } });",
])('says that %s is not saved', (code) => {
  expect(run(LIST + FORM + code)).toEqual([
    noField('Stage', "Write 'stage'.", 'the value is not saved'),
  ]);
});

it('reads the values of saveRecord as the server does', () => {
  const save = (key: string) => run(`saveRecord({ entityName: 'deal', values: { ${key}: 1 } });`);
  expect(save('Stage')).toEqual([]);
  expect(save("'Close Date'")).toEqual([
    noField('Close Date', "Write 'closedate'.", 'the value is not saved'),
  ]);
});

it('says that a filter cannot be answered', () => {
  expect(run("useRecordList({ entityName: 'deal', filter: 'stag eq 2' });")).toEqual([
    noField('stag', "Write 'stage'.", 'the server cannot filter by it'),
  ]);
});

it.each([
  'form.setValues({ company: company.id });',
  "form.setValue('company', companyId);",
  "saveRecord({ entityName: 'deal', values: { company: id } });",
])('reports an id for the record behind a lookup in %s', (code) => {
  expect(run(FORM + code)).toEqual([
    "'company' is the record behind the lookup, and this is an id. Write 'companyid' instead.",
  ]);
});

it.each(['`company eq ${id}`', "'stage eq 1 and company ne ' + id", '"company eq \'Acme\'"'])(
  'reports the record behind a lookup in the filter %s',
  (filter) => {
    expect(run(`useRecordList({ entityName: 'deal', filter: ${filter} });`)).toEqual([
      "'company' is the record behind the lookup, and cannot be compared with a value. Write 'companyid eq' and an id without quotes, or 'company/' and the logical name of one of its fields.",
    ]);
  },
);

it.each([
  "useRecordList({ entityName: 'deal', filter: `companyid eq ${id}` });",
  "useRecordList({ entityName: 'deal', filter: \"company/name eq 'Acme'\" });",
  "useRecordList({ entityName: 'deal', filter: 'company eq null' });",
  'form.setValues({ companyid: company.id });',
  "form.setValues({ company: { name: 'Acme' } });",
  'list.records.map((deal) => deal.company?.name);',
])('leaves the lookup in %s', (code) => {
  expect(run(LIST + FORM + code)).toEqual([]);
});

it('looks into the record behind a lookup', () => {
  expect(run(LIST + 'list.records.map((deal) => deal.company?.Name);')).toEqual([
    expect.stringContaining("'company' has no field with the logical name 'Name'"),
  ]);
});

it('reports a key where the entity is not known', () => {
  const code =
    "import type { IRecord } from '@eavfw/core'; const f = (record: IRecord) => record.Stage;";
  expect(run(code)).toEqual([noField('Stage', "Write 'stage'.")]);
  expect(run('const f = (record) => record.values.Stage;')).toHaveLength(1);
  expect(run('const f = (record) => record.revenue;')).toEqual([]);
});

it.each([
  ["useRecordList({ entityName: 'deel' });", "The manifest has no entity 'deel'. Write 'deal'."],
  ["recordUrl('invoice', id);", "The manifest has no entity 'invoice'. There is 'identity'"],
  ["model.get('Deals');", "The manifest has no entity 'Deals'. Write 'deal'."],
  ['<EavPage entityName="Kunde" />;', "The manifest has no entity 'Kunde'."],
  [
    "useRecordList({ entityName: 'deal', viewName: 'won' });",
    "'deal' has no view 'won' in manifest.g.json, so the first view is shown instead. Write 'Won'.",
  ],
  ["listUrl('deal', 'Lost');", "'deal' has no view 'Lost'"],
  [
    "useRecordForm({ entityName: 'deal', formName: 'Quick' });",
    "'deal' has no form 'Quick' in manifest.g.json, so the form is empty. There is 'Main'.",
  ],
  [
    '<EavProvider appName="Default App" />;',
    "The manifest has no app 'Default App' in manifest.g.json, so there is nothing to show. Write 'DefaultApp'.",
  ],
  ['<DashboardPage dashboardName="Sale" />;', "The manifest has no dashboard 'Sale'"],
  [
    "list.setFilter('stage', { operator: 'equals', value: 1 });",
    "'deal' has no column with the key 'stage', so the filter does nothing. Write 'Stage'.",
  ],
  [
    "useRecordList({ entityName: 'deal', viewName: 'Won', start: { filters: { Stage: f } } });",
    "The view 'Won' of 'deal' has no column with the key 'Stage', so the filter does nothing. There is 'Name', 'Company'.",
  ],
])('reports %s', (code, message) => {
  expect(run(LIST + code)).toEqual([expect.stringContaining(message)]);
});

it.each([
  'list.records.map((deal) => [deal.id, deal.name, deal.stage, deal.company, deal.entityName]);',
  "list.records.map((deal) => deal['stage@formatted']);",
  'list.records.map((deal) => deal.toString());',
  'list.records.length;',
  'list.entity.logicalName;',
  'list.isLoading;',
  'form.values.closedate; form.setValues({ companyid: id });',
  "list.setFilter('Close Date', null);",
  "useRecordList({ entityName: 'Deal' });",
  "useRecordList({ entityName: 'deal', filter: \"contains(name,'Stag eq 1') and Stage eq 2\" });",
  "useRecordList({ entityName: 'deal', filter: 'company/name eq null' });",
  "useRecordList({ entityName: 'company', filter: 'deals/any(d: d/stage eq 1)' });",
  'useRecordList({ entityName, viewName, filter });',
  'useRecordForm({ entityName: null, fields });',
  "const users = useRecordList({ entityName: 'systemuser' }); users.records.map((u) => [u.email, u.name]);",
  "const companies = useRecordList({ entityName: 'company' }); companies.records.map((c) => c.deals);",
  'let deal = list.records[0]; deal = other; deal.Total;',
  'const stage = { Stage: 1 }; stage.Stage;',
])('leaves %s', (code) => {
  expect(run(LIST + FORM + code)).toEqual([]);
});

it('says so when there is no manifest, once for a file', () => {
  const code = LIST + FORM + 'list.records.map((deal) => deal.Stage);';
  expect(run(code, '/none.json')).toEqual([
    "The names in this file were not checked, because there is no /none.json. Run 'dotnet eavfw generate' in the root of the app, or write where the file is in settings.eavfw.manifest in the configuration of ESLint.",
  ]);
});

it('leaves files that do not use EAVFW', () => {
  expect(runRule('code-names-unknown-field', "useRecordList({ entityName: 'x' });")).toEqual([]);
});
