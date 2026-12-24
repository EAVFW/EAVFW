import type { EntityDefinition } from '@eavfw/manifest';
import { expect, it } from 'vitest';

import type { Values } from '../data/values';
import { EntityModel } from '../model/EntityModel';
import { buildFormModel, getFields } from '../model/formModel';
import { testAppManifest, withTask } from '../testAppManifest';
import { applyRules } from './applyRules';

const main = testAppManifest.entities.Task.forms?.Main;
const place = { tab: 'A', column: 'C', section: 'S' };
const isDone = "@equals(formvalue('done'), true)";

/** The form of a task as it is for these values. */
function buildFor(values: Values, tab: object, section: object, columns: object) {
  const tabs = { A: { ...tab, columns: { C: { sections: { S: section } } } }, B: { title: 'B' } };
  const forms = {
    Main: { ...main, layout: { tabs }, columns },
  } as unknown as EntityDefinition['forms'];
  const model = new EntityModel(withTask({ forms }), '1033');
  const form = buildFormModel(model, model.get('task'));
  return applyRules(form, { values, user: null, functions: {} });
}

const columns = {
  Name: place,
  Notes: { ...place, required: isDone, readonly: `@not(${isDone.slice(1)})` },
  Hours: { ...place, label: "@concat('Hours of ', formvalue('name'))" },
};

it('works out what a field is called and whether it can and must be filled in', () => {
  const [, notes, hours] = getFields(buildFor({ done: true, name: 'A' }, {}, {}, columns).tabs);
  expect(notes).toMatchObject({ required: true, readOnly: false });
  expect(hours.label).toBe('Hours of A');
  const [, before] = getFields(buildFor({}, {}, {}, columns).tabs);
  expect(before).toMatchObject({ required: false, readOnly: true });
});

it('leaves out a field, a section or a tab', () => {
  const hidden = { visible: isDone };
  const keysOf = (...form: Parameters<typeof buildFor>) => buildFor(...form).tabs.map((t) => t.key);
  expect(keysOf({ done: true }, hidden, {}, columns)).toEqual(['A', 'B']);
  expect(keysOf({}, hidden, {}, columns)).toEqual(['B']);
  expect(buildFor({}, {}, hidden, columns).tabs[0].columns[0].sections).toEqual([]);
  const fields = getFields(
    buildFor({}, {}, {}, { Name: { ...place, ...hidden }, Due: place }).tabs,
  );
  expect(fields.map(({ logicalName }) => logicalName)).toEqual(['due']);
});

it('works out titles', () => {
  const title = "@concat('Task: ', formvalue('name'))";
  const [tab] = buildFor({ name: 'A' }, { title }, { title }, columns).tabs;
  expect(tab.title).toBe('Task: A');
  expect(tab.columns[0].sections[0].title).toBe('Task: A');
});
