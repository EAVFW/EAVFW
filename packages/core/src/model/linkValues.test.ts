import { testAppManifest } from '../testAppManifest';
import { EntityModel } from './EntityModel';
import { getLinkValues } from './linkValues';

const model = new EntityModel(testAppManifest, '1033');
const project = { entityName: 'project', recordId: 'p1' };

it('points the lookups of an entity at a record of their kind', () => {
  expect(getLinkValues(model, 'task', project)).toEqual({ projectid: 'p1' });
});

it('gives nothing for an entity without such a lookup, or none at all', () => {
  expect(getLinkValues(model, 'project', project)).toEqual({});
  expect(getLinkValues(model, 'dashboards', project)).toEqual({});
});
