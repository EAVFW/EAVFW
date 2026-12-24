import type { EntityDefinition, ManifestDefinition } from '@eavfw/manifest';

const attribute = (displayName: string, type: unknown, rest: object = {}) => ({
  logicalName: displayName.toLowerCase().replace(/ /g, ''),
  schemaName: displayName.replace(/ /g, ''),
  displayName,
  type,
  ...rest,
});

const key = attribute('Id', 'guid', { isPrimaryKey: true });
const name = attribute('Name', { type: 'string', required: true }, { isPrimaryField: true });

const place = (section: string, tab = 'GENERAL', column = 'FIRST') => ({ tab, column, section });

/** Invented. Projects with tasks, for tests that use whole pages. */
export const testAppManifest = {
  apps: { DefaultApp: { title: 'Planner' } },
  errorMessages: {},
  entities: {
    Project: {
      logicalName: 'project',
      schemaName: 'Project',
      collectionSchemaName: 'Projects',
      displayName: 'Project',
      pluralName: 'Projects',
      sitemap: { app: 'DefaultApp', area: 'Work', group: 'Planning', order: 1 },
      attributes: { Name: name, Id: key },
      forms: {
        Main: {
          type: 'Main',
          layout: {
            tabs: {
              GENERAL: { title: 'General', columns: { FIRST: { sections: { A: {} } } } },
              TASKS: { title: 'Tasks', columns: { FIRST: { sections: { A: {} } } } },
            },
          },
          columns: { Name: place('A') },
        },
      },
    },
    Task: {
      logicalName: 'task',
      schemaName: 'Task',
      collectionSchemaName: 'Tasks',
      displayName: 'Task',
      pluralName: 'Tasks',
      sitemap: {
        all: { app: 'DefaultApp', area: 'Work', group: 'Planning', order: 2 },
        late: {
          app: 'DefaultApp',
          area: 'Work',
          group: 'Planning',
          order: 3,
          title: 'Late tasks',
          viewName: 'Late',
          roles: { allowed: ['Editor'] },
        },
        secret: {
          app: 'DefaultApp',
          area: 'Work',
          group: 'Planning',
          order: 4,
          title: 'For managers',
          roles: { allowed: ['Manager'] },
        },
      },
      attributes: {
        Name: name,
        Id: key,
        Notes: attribute('Notes', { type: 'MultilineText' }),
        Hours: attribute('Hours', 'decimal'),
        People: attribute('People', 'integer'),
        Done: attribute('Done', 'boolean'),
        Status: attribute('Status', { type: 'choice', options: { Open: 0, Closed: 1 } }),
        Due: attribute('Due', 'date'),
        'Project Id': attribute('Project Id', {
          type: 'lookup',
          referenceType: 'Project',
          forms: { Main: { type: 'Main', ...place('A', 'TASKS') } },
        }),
        Budget: attribute('Budget', 'decimal'),
      },
      views: {
        All: {
          title: 'All tasks',
          columns: { Name: {}, Hours: { sorted: 'descending' }, Status: {}, 'Project Id': {} },
        },
        Late: { title: 'Late tasks', filter: 'status eq 0', columns: { Name: {} } },
        Managed: { title: 'Managed', roles: { allowed: ['Manager'] }, columns: { Name: {} } },
      },
      forms: {
        Main: {
          type: 'Main',
          layout: {
            tabs: {
              GENERAL: {
                title: 'General',
                columns: { FIRST: { sections: { A: {} } }, SECOND: { sections: { B: {} } } },
              },
              MORE: { title: 'More', columns: { FIRST: { sections: { C: {} } } } },
            },
          },
          columns: {
            Name: place('A'),
            Notes: place('A'),
            Hours: place('A'),
            People: place('A'),
            Done: place('B', 'GENERAL', 'SECOND'),
            Status: place('B', 'GENERAL', 'SECOND'),
            Due: place('B', 'GENERAL', 'SECOND'),
            'Project Id': place('B', 'GENERAL', 'SECOND'),
            Budget: { ...place('C', 'MORE'), required: true },
          },
        },
      },
    },
  },
} as unknown as ManifestDefinition;

/** The same with other settings for tasks, and for the manifest itself. */
export function withTask(change: Partial<EntityDefinition>, rest: object = {}): ManifestDefinition {
  const { entities } = testAppManifest;
  return {
    ...testAppManifest,
    ...rest,
    entities: { ...entities, Task: { ...entities.Task, ...change } },
  } as ManifestDefinition;
}

const { All } = testAppManifest.entities.Task.views ?? {};
const { Main } = testAppManifest.entities.Task.forms ?? {};

/** The same with something changed in the view of tasks. */
export const withTaskView = (change: object): ManifestDefinition =>
  withTask({ views: { All: { ...All, ...change } } as EntityDefinition['views'] });

/** The same with something changed in the form of tasks. */
export const withTaskForm = (change: object): ManifestDefinition =>
  withTask({ forms: { Main: { ...Main, ...change } } as EntityDefinition['forms'] });

/** The same with something changed in some of its entities. */
export const withEntities = (
  changes: Record<string, object>,
  { entities, ...rest }: ManifestDefinition = testAppManifest,
): ManifestDefinition => ({
  ...rest,
  entities: {
    ...entities,
    ...Object.fromEntries(
      Object.entries(changes).map(([key, change]) => [key, { ...entities[key], ...change }]),
    ),
  },
});

/** The same with projects in an area of their own, `Office`. */
export const twoAreaManifest = withEntities({
  Project: { sitemap: { app: 'DefaultApp', area: 'Office', group: 'Planning', order: 9 } },
});

const project = (id: string, title: string) => ({ id, name: title });

/** Records for the manifest above, as the server sends them. */
export const testRecords = {
  project,
  task: (number: number) => ({
    id: `t${number}`,
    name: `Task ${number}`,
    hours: number,
    status: 0,
    projectid: 'p1',
    project: project('p1', 'Garden'),
    budget: 1,
  }),
};
