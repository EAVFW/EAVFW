import type { EntityDefinition } from '@eavfw/manifest';
import { expect, it } from 'vitest';

import { withTask } from '../testAppManifest';
import { EntityModel } from './EntityModel';
import { getWizardCommands, getWizardForNew } from './wizardTriggers';

const make = (triggers: object) => {
  const wizards = { Plan: { title: 'Plan', triggers, tabs: {} } };
  const model = new EntityModel(
    {
      ...withTask({ wizards: wizards as unknown as EntityDefinition['wizards'] }),
      localization: { planAhead: { value: 'plan ahead' } },
    } as unknown as EntityModel['manifest'],
    '1033',
  );
  return { model, entity: model.get('task') };
};
const scope = { values: {}, user: null, functions: {} };

it('finds the wizard for a new record', () => {
  expect(getWizardForNew(make({ onNew: { ribbon: 'NEW' } }).entity)).toBe('Plan');
  expect(getWizardForNew(make({ onNew: { ribbon: {} } }).entity)).toBeNull();
});

it('names the commands after their triggers, in the words of the manifest', () => {
  const { model, entity } = make({
    planAhead: { ribbon: { iconProps: { iconName: 'Calendar' } } },
    later: { ribbon: {}, visibleForForms: false },
    secret: { ribbon: { roles: { allowed: ['Manager'] } } },
    onNew: { ribbon: 'NEW' },
  });
  const find = (place: 'list' | 'form') =>
    getWizardCommands(model, entity, place, scope).map(({ label, icon }) => [label, icon]);
  expect(find('list')).toEqual([
    ['Plan ahead', 'Calendar'],
    ['Later', null],
  ]);
  expect(find('form')).toEqual([['Plan ahead', 'Calendar']]);
});
