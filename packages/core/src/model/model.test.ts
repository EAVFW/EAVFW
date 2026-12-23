import { describe, expect, it } from 'vitest';
import type { ManifestDefinition } from '@eavfw/manifest';

import { mapServerErrors } from '../data/saveRecord';
import { EntityModel } from './EntityModel';
import { buildFormModel } from './formModel';
import { formatValue } from './formatValue';
import { buildListColumns, buildListQuery, buildNavigation } from './listModel';

const attribute = (logicalName: string, type: unknown, rest: object = {}) => ({
  logicalName,
  schemaName: logicalName,
  displayName: logicalName,
  type,
  ...rest,
});

const manifest = {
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

const danish = new EntityModel(manifest, '1030');
const permission = danish.get('permission');
const link = danish.get('Role Permission');

describe('buildFormModel', () => {
  const form = buildFormModel(danish, permission);

  it('keeps only tabs, columns and sections with content', () => {
    expect(form.tabs.map((t) => t.key)).toEqual(['GENERAL', 'ROLES']);
    expect(form.tabs[0].columns.map((c) => c.key)).toEqual(['FIRST']);
  });

  it('localizes and hides fields with visible: false', () => {
    const { fields } = form.tabs[0].columns[0].sections[0];
    expect(form.tabs[0].title).toBe('Generelt');
    expect(fields.map((f) => f.label)).toEqual(['Navn', 'description']);
    expect(fields[1].kind).toBe('multiline');
  });

  it('reports expressions instead of ignoring them', () => {
    expect(form.unsupported).toEqual(['Description: visible']);
  });

  it('places related lists where the lookup asks for them', () => {
    const [related] = form.tabs[1].columns[0].sections[0].related;
    expect(related).toMatchObject({ entityName: 'rolepermission', lookupName: 'permissionid' });
  });

  it('builds a form for entities without one', () => {
    const { fields } = buildFormModel(danish, link).tabs[0].columns[0].sections[0];
    expect(fields.map((f) => f.logicalName)).toEqual(['name', 'permissionid']);
    expect(fields[1]).toMatchObject({ lookupEntity: 'permission', required: true });
  });
});

describe('lists', () => {
  it('expands lookups, escapes search text and combines filters', () => {
    const columns = buildListColumns(danish, link);
    const { rows, count } = buildListQuery(danish, link, columns, {
      filter: 'a eq 1 or b eq 2',
      search: "O'Hara & co",
      page: 2,
      pageSize: 10,
    });
    const query = new URLSearchParams(rows);
    expect(query.get('$expand')).toBe('permission($select=name)');
    expect(query.get('$filter')).toBe("(a eq 1 or b eq 2) and (contains(name,'O''Hara & co'))");
    expect(query.get('$skip')).toBe('20');
    expect(new URLSearchParams(count).get('$top')).toBe('0');
  });

  it('formats lookups, choices and empty values', () => {
    const [, , level] = buildListColumns(danish, permission);
    const [, lookup] = buildListColumns(danish, link);
    const words = { yes: 'Ja', no: 'Nej' };
    const record = { id: '1', level: 2, permission: { id: '2', name: 'Læs' } };
    expect(formatValue(danish, level.field, record, words)).toBe('Høj');
    expect(formatValue(danish, lookup.field, record, words)).toBe('Læs');
    expect(formatValue(danish, level.field, { id: '1' }, words)).toBe('');
  });

  it('builds navigation from the sitemap', () => {
    expect(buildNavigation(danish, 'DefaultApp')).toEqual([
      { title: 'Security', items: [{ entityName: 'permission', title: 'Rettigheder' }] },
    ]);
  });
});

describe('mapServerErrors', () => {
  it('translates and attaches errors to their field', () => {
    const errors = mapServerErrors(danish, 'permission', [
      { Code: 'err-max', ErrorArgs: [5], AttributeSchemaName: 'Name' },
      { Error: 'No access' },
    ]);
    expect(errors).toEqual({ fields: { name: ['Højst 5 tegn'] }, general: ['No access'] });
  });
});
