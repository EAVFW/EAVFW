import type { ManifestDefinition } from '@eavfw/manifest';

import { EntityModel } from './EntityModel';

const attribute = (logicalName: string, type: unknown, rest: object = {}) => ({
  logicalName,
  schemaName: logicalName,
  displayName: logicalName,
  type,
  ...rest,
});

/** Invented. Small enough to read, with one example of each thing the tests ask about. */
export const testManifest = {
  apps: {},
  errorMessages: { '1030': { 'err-max': 'Højst {0} tegn' } },
  entities: {
    Permission: {
      logicalName: 'permission',
      schemaName: 'Permission',
      collectionSchemaName: 'Permissions',
      displayName: 'Permission',
      pluralName: 'Permissions',
      locale: { '1030': { displayName: 'Rettighed', pluralName: 'Rettigheder' } },
      sitemap: { app: 'DefaultApp', area: 'Administration', group: 'Security' },
      attributes: {
        Name: attribute('name', 'string', {
          isPrimaryField: true,
          locale: { '1030': { displayName: 'Navn' } },
        }),
        Description: attribute('description', { type: 'MultilineText' }),
        Level: attribute('level', {
          type: 'choice',
          options: { Low: 1, High: { value: 2, locale: { '1030': { displayName: 'Høj' } } } },
        }),
        Id: attribute('id', 'guid', { isPrimaryKey: true }),
        'Row Version': attribute('rowversion', 'binary', { isRowVersion: true }),
      },
      forms: {
        Main: {
          type: 'Main',
          name: 'Main Information',
          layout: {
            tabs: {
              GENERAL: {
                title: 'General',
                locale: { '1030': { title: 'Generelt' } },
                columns: { FIRST: { sections: { A: {} } }, SECOND: { sections: { EMPTY: {} } } },
              },
              ROLES: { title: 'Roles', columns: { FIRST: { sections: { A: {} } } } },
              UNUSED: { title: 'Unused', columns: { FIRST: { sections: { A: {} } } } },
            },
          },
          columns: {
            Name: { tab: 'GENERAL', column: 'FIRST', section: 'A' },
            Description: { tab: 'GENERAL', column: 'FIRST', section: 'A', visible: '@f()' },
            Level: { tab: 'GENERAL', column: 'FIRST', section: 'A', visible: false },
          },
        },
      },
    },
    'Role Permission': {
      logicalName: 'rolepermission',
      schemaName: 'RolePermission',
      collectionSchemaName: 'RolePermissions',
      displayName: 'Role Permission',
      pluralName: 'Role Permissions',
      attributes: {
        Name: attribute('name', 'string', { isPrimaryField: true }),
        Id: attribute('id', 'guid', { isPrimaryKey: true }),
        Permission: attribute('permissionid', {
          type: 'lookup',
          referenceType: 'Permission',
          required: true,
          forms: { Main: { type: 'Main', tab: 'ROLES', column: 'FIRST', section: 'A' } },
        }),
      },
    },
  },
} as unknown as ManifestDefinition;

export const danishModel = new EntityModel(testManifest, '1030');
export const permission = danishModel.get('permission');
export const rolePermission = danishModel.get('Role Permission');
