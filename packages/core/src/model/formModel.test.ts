import type { AttributeDefinition, EntityDefinition } from '@eavfw/manifest';
import { describe, expect, it } from 'vitest';

import { buildFormModel, getDialogFormNames, getFields } from './formModel';
import { danishModel, permission, rolePermission } from './testManifest';

describe('buildFormModel', () => {
  const form = buildFormModel(danishModel, permission);

  it('keeps every visible tab and column, so the layout is as the manifest says', () => {
    expect(form.tabs.map((t) => t.key)).toEqual(['GENERAL', 'ROLES', 'UNUSED']);
    expect(form.tabs[0].columns.map((c) => c.key)).toEqual(['FIRST', 'SECOND']);
  });

  it('localizes and hides fields with visible: false', () => {
    const { fields } = form.tabs[0].columns[0].sections[0];
    expect(form.tabs[0].title).toBe('Generelt');
    expect(fields.map((f) => f.label)).toEqual(['Navn', 'description']);
    expect(fields[1].kind).toBe('multiline');
  });

  it('places related lists where the lookup asks for them', () => {
    const [related] = form.tabs[1].columns[0].sections[0].related;
    expect(related.entityName).toBe('rolepermission');
    expect(related.pointBack.getFilter('p1')).toBe('permissionid eq p1');
    expect(related.pointBack.getStartValues('p1')).toEqual({ permissionid: 'p1' });
  });

  it('hides fields from users without an allowed role', () => {
    const place = { tab: 'A', column: 'B', section: 'C' };
    const entity = {
      ...permission,
      forms: {
        Main: {
          type: 'Main',
          layout: { tabs: { A: { columns: { B: { sections: { C: {} } } } } } },
          columns: { Name: place, Level: { ...place, roles: { allowed: ['Admin'] } } },
        },
      },
    } as unknown as EntityDefinition;
    const names = (roles: string[]) =>
      getFields(buildFormModel(danishModel, entity, { user: { roles } }).tabs).map((f) => f.key);
    expect(names(['Reader'])).toEqual(['Name']);
    expect(names(['Admin'])).toEqual(['Name', 'Level']);
  });

  it('builds a form for entities without one', () => {
    const { fields } = buildFormModel(danishModel, rolePermission).tabs[0].columns[0].sections[0];
    expect(fields.map((f) => f.logicalName)).toEqual(['name', 'permissionid']);
    expect(fields[1]).toMatchObject({ lookupEntity: 'permission', required: true });
  });

  it('shows the row version as well when the default form has every attribute', () => {
    const entity = { ...permission, forms: undefined } as unknown as EntityDefinition;
    const { name, tabs } = buildFormModel(danishModel, entity, { defaultForm: 'allAttributes' });
    expect(name).toBeNull();
    expect(getFields(tabs).map((f) => f.key)).toEqual([
      'Name',
      'Description',
      'Level',
      'Row Version',
    ]);
    expect(getFields(tabs)[3]).toMatchObject({ kind: 'text', readOnly: true });
  });

  it('uses the form made for dialogs when there is one', () => {
    const forms = { Main: { type: 'Main' }, Quick: { type: 'Modal' } };
    const entity = { ...permission, forms } as unknown as EntityDefinition;
    const lookup = rolePermission.attributes.Permission;
    expect(getDialogFormNames(entity, lookup)).toEqual(['Quick']);
    expect(getDialogFormNames(permission, lookup)).toEqual([]);
  });

  it('uses the dialog forms a lookup names, those the entity has', () => {
    const forms = { Quick: { type: 'Modal' }, Full: { type: 'Modal' } };
    const entity = { ...permission, forms } as unknown as EntityDefinition;
    const naming = (...names: string[]) => {
      const named = Object.fromEntries(names.map((name) => [name, { type: 'Modal' }]));
      return { type: { type: 'lookup', forms: named } } as unknown as AttributeDefinition;
    };
    expect(getDialogFormNames(entity, naming('Full'))).toEqual(['Full']);
    expect(getDialogFormNames(entity, naming('Gone'))).toEqual(['Quick']);
    expect(getDialogFormNames(entity, naming('Full', 'Quick'))).toEqual(['Full', 'Quick']);
  });
});
