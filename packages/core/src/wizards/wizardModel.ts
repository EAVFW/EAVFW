import type { Values } from '../data/values';
import { entriesOf, localize } from '../model/EntityModel';
import type { EntityModel } from '../model/EntityModel';
import { buildFormModel, buildTabs } from '../model/formModel';
import { isAllowed } from '../model/roles';
import type { RoleRule } from '../model/roles';
import type { FieldModel, FormModel, SectionModel, Settings } from '../model/types';
import { findSchemaSections, getSchemaDefaults, readSchemaSection } from './schemaSections';
import type { SchemaSection } from './schemaSections';

export interface WizardModel {
  title: string;
  /** The steps are its tabs, so rules, checks and controls work as on a form. */
  form: FormModel;
  /** What it starts with. */
  defaults: Values;
  schemas: SchemaSection[];
}

type Content = Pick<SectionModel, 'fields' | 'related' | 'columns'>;

/**
 * A wizard of the manifest. A section names fields of the entity under `fields`, describes some of
 * its own with a `schema`, or shows a `form` of an entity.
 */
export function buildWizard(
  model: EntityModel,
  entityName: string,
  wizardName: string,
  user: { roles: string[] } | null,
): WizardModel {
  const entity = model.get(entityName);
  const wizard = entity.wizards?.[wizardName];
  if (!wizard) throw new Error(`"${entityName}" has no wizard named "${wizardName}"`);
  const attributes = model.attributes(entity);
  const getFields = (section: Settings): FieldModel[] =>
    entriesOf(section.fields)
      .filter(([key, field]) => attributes[key] && field.visible !== false)
      .filter(([, field]) => isAllowed(field.roles as RoleRule | undefined, user))
      .map(([key, field]) => model.field(key, attributes[key], field));
  const getForm = (form: unknown): Content => {
    const other = (typeof form === 'string' ? { form } : form) as { entity?: string; form: string };
    const shown = buildFormModel(model, model.get(other.entity ?? entityName), {
      formName: other.form,
      user,
    });
    return { fields: [], related: [], columns: shown.tabs.flatMap(({ columns }) => columns) };
  };
  const getContent = (section: Settings): Content => {
    if (section.form) return getForm(section.form);
    const fields = section.schema
      ? (readSchemaSection(model, section)?.fields ?? [])
      : getFields(section);
    return { fields, related: [] };
  };
  const schemas = findSchemaSections(model, wizard.tabs);
  return {
    schemas,
    defaults: getSchemaDefaults(schemas),
    title: localize(wizard, 'title', model.locale) ?? wizardName,
    form: {
      name: wizardName,
      tabs: buildTabs(model, wizard.tabs, (_tab, _column, _section, settings) =>
        getContent(settings),
      ),
      ribbon: undefined,
      buttons: { save: null, cancel: null },
      settings: { ...wizard },
    },
  };
}
