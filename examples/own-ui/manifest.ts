import { readManifest } from '@eavfw/core';
import type { EntityModel } from '@eavfw/core';

type Manifest = EntityModel['manifest'];

/** Fills in the form and saves it. No code is needed for it. */
const finish = {
  text: 'Finish',
  visible: "@not(equals(formvalue('status'), 1))",
  workflow: {
    actions: {
      fill: { type: 'UpdateRecord', inputs: { data: { status: 1 } } },
      store: { type: 'SaveForm', runAfter: { fill: ['Succeeded'] } },
    },
  },
};
const forManagers = { roles: { allowed: ['Manager'] } };

/** For an entity that the server's manifest does not say how to show. */
const columns = { Name: { tab: 'GENERAL', column: 'FIRST', section: 'NAMES' } };
const sections = { NAMES: {} };
const simpleForm = {
  type: 'Main' as const,
  name: 'Main',
  layout: { tabs: { GENERAL: { title: 'General', columns: { FIRST: { sections } } } } },
  columns,
};
const simpleView = { title: 'All', columns: { Name: { sorted: 'ascending' as const } } };

/** The manifest of the server, with what this app wants to be different. */
export function makeManifest(json: unknown): Manifest {
  const manifest = readManifest(json);
  const { Task, Project } = manifest.entities;
  const { locale = {}, views = {}, forms = {} } = Task;
  const names = { pluralName: 'To do' };
  const changed = {
    ...Task,
    ...names,
    // What `locale` says wins, so a name is changed there too.
    locale: { ...locale, '1033': { ...locale['1033'], ...names } },
    views: { ...views, All: { ...views.All, ribbon: { delete: forManagers } } },
    forms: {
      ...forms,
      Main: { ...forms.Main, ribbon: { finish, addHour: {}, delete: forManagers } },
    },
  };
  const shown = { views: { All: simpleView }, forms: { Main: simpleForm }, ...Project };
  return { ...manifest, entities: { ...manifest.entities, Task: changed, Project: shown } };
}
