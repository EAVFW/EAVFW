import type { EntityDefinition } from '@eavfw/manifest';
import { expect, it } from 'vitest';

import { EntityModel } from '../model/EntityModel';
import { getFields } from '../model/formModel';
import { withTask } from '../testAppManifest';
import { buildWizard } from './wizardModel';

const fields = {
  Name: { required: false },
  Notes: { visible: false },
  Hours: { roles: { allowed: ['Manager'] } },
  Unknown: {},
};
const wizards = {
  Plan: {
    title: 'Plan',
    locale: { '1030': { title: 'Planlæg' } },
    triggers: {},
    tabs: {
      A: { title: 'What', columns: { C: { sections: { S: { fields } } } } },
      B: { control: 'Summary' },
    },
  },
} as unknown as EntityDefinition['wizards'];

const build = (locale: string, roles: string[]) =>
  buildWizard(new EntityModel(withTask({ wizards }), locale), 'task', 'Plan', { roles });

it('makes a step of each tab, with the fields the section names', () => {
  const { title, form } = build('1030', []);
  expect(title).toBe('Planlæg');
  expect(form.tabs.map(({ key }) => key)).toEqual(['A', 'B']);
  expect(getFields(form.tabs).map(({ logicalName }) => logicalName)).toEqual(['name']);
});

it('follows roles', () => {
  const names = getFields(build('1033', ['Manager']).form.tabs).map((field) => field.logicalName);
  expect(names).toEqual(['name', 'hours']);
});

it('says so when there is no such wizard', () => {
  const model = new EntityModel(withTask({ wizards }), '1033');
  expect(() => buildWizard(model, 'task', 'Other', null)).toThrow('has no wizard named "Other"');
});
