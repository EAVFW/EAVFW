import { describe, expect, it } from 'vitest';

import { buildFormModel } from './formModel';
import { danishModel, permission, rolePermission } from './testManifest';

describe('buildFormModel', () => {
  const form = buildFormModel(danishModel, permission);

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
    const { fields } = buildFormModel(danishModel, rolePermission).tabs[0].columns[0].sections[0];
    expect(fields.map((f) => f.logicalName)).toEqual(['name', 'permissionid']);
    expect(fields[1]).toMatchObject({ lookupEntity: 'permission', required: true });
  });
});
