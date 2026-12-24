import { entriesOf, localize } from '../model/EntityModel';
import type { EntityModel } from '../model/EntityModel';
import { buildTabs } from '../model/formModel';
import { isAllowed } from '../model/roles';
import type { RoleRule } from '../model/roles';
import type { FieldModel, FormModel, Settings } from '../model/types';

export interface WizardModel {
  title: string;
  /** The steps are its tabs, so rules, checks and controls work as on a form. */
  form: FormModel;
}

/** A wizard of the manifest. Its sections name their own fields under `fields`. */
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
  return {
    title: localize(wizard, 'title', model.locale) ?? wizardName,
    form: {
      name: wizardName,
      tabs: buildTabs(model, wizard.tabs, (_tab, _column, _section, settings) => ({
        fields: getFields(settings),
        related: [],
      })),
      ribbon: undefined,
      buttons: { save: null, cancel: null },
      settings: { ...wizard },
    },
  };
}
