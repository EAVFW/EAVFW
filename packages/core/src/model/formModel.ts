import type { AttributeDefinition, EntityDefinition } from '@eavfw/manifest';

import type { Preset } from '../preset';
import { entriesOf, EntityModel, getFieldKind, getTypeInfo, localize } from './EntityModel';
import { isAllowed } from './roles';
import type { RoleRule } from './roles';
import type {
  ColumnModel,
  FieldModel,
  FormModel,
  RelatedModel,
  SectionModel,
  Settings,
  TabModel,
} from './types';

export interface Placement {
  tab?: string;
  column?: string;
  section?: string;
}

type Dictionary = Record<string, Record<string, unknown>>;

const sameKey = (a: unknown, b: unknown): boolean =>
  String(a ?? '').toLowerCase() === String(b ?? '').toLowerCase();

/** Where a field or related list is placed in the layout. */
export const matches = (
  placement: Placement,
  tab: string,
  column: string,
  section: string,
): boolean =>
  sameKey(placement.tab, tab) &&
  sameKey(placement.column, column) &&
  sameKey(placement.section, section);

/** A lookup that puts a list of its records on a form of the entity it points at. */
export interface RelatedForm {
  entity: EntityDefinition;
  attributeKey: string;
  attribute: AttributeDefinition;
  formKey: string;
  form: Settings;
}

/** The lists other entities have on a form, also those that point at the base entity. */
export function findRelatedForms(
  model: EntityModel,
  entity: EntityDefinition,
  formName: string,
): RelatedForm[] {
  const targets = entity.TPT ? [entity, model.get(entity.TPT)] : [entity];
  const isTarget = (name: unknown) =>
    targets.some((target) => target.logicalName === model.find(String(name))?.logicalName);
  return model.entities.flatMap((candidate) =>
    Object.entries(candidate.attributes).flatMap(([attributeKey, attribute]) => {
      const { name, props } = getTypeInfo(attribute);
      const references = (props.referenceTypes as unknown[] | undefined) ?? [props.referenceType];
      if (name !== 'lookup' || !references.some(isTarget)) return [];
      return entriesOf(props.forms)
        .filter(([key, form]) => key === formName || form.name === formName)
        .filter(([, form]) => form.type === 'Main')
        .map(([formKey, form]) => ({
          entity: candidate,
          attributeKey,
          attribute,
          formKey,
          form,
        }));
    }),
  );
}

const getRelated = (
  model: EntityModel,
  entity: EntityDefinition,
  formName: string,
): Array<RelatedModel & Placement> =>
  findRelatedForms(model, entity, formName)
    .filter(({ attribute }) => getFieldKind(attribute) === 'lookup')
    .map(({ entity: candidate, attribute, form }) => ({
      key: `${candidate.logicalName}.${attribute.logicalName}`,
      entityName: candidate.logicalName,
      title: model.title(candidate, true),
      lookupName: attribute.logicalName,
      viewName: form.view as string | undefined,
      filter: form.filter as string | undefined,
      ribbon: form.ribbon,
      tab: form.tab as string,
      column: form.column as string,
      section: form.section as string,
    }));

type Attributes = Array<[key: string, attribute: AttributeDefinition]>;

const oneTab = (title: string, columns: ColumnModel[]): FormModel => ({
  name: null,
  tabs: [{ key: 'default', title, visibleOnCreate: true, columns, settings: {} }],
  ribbon: undefined,
  buttons: { save: null, cancel: null },
  settings: {},
});

const oneSection = (key: string, fields: FieldModel[]): ColumnModel => ({
  key,
  sections: [{ key: 'default', fields, related: [], settings: {} }],
});

/** Entities without a form still get one. */
function buildDefaultForm(
  model: EntityModel,
  entity: EntityDefinition,
  content: Preset['defaultForm'],
): FormModel {
  const attributes: Attributes = Object.entries(model.attributes(entity)).filter(
    ([, a]) => !a.isPrimaryKey,
  );
  if (content === 'allAttributes') {
    const fields = attributes.map(([key, a]): FieldModel => {
      const field = model.field(key, a);
      return a.isRowVersion ? { ...field, kind: 'text', readOnly: true } : field;
    });
    return oneTab('General Information', [oneSection('first', fields), oneSection('second', [])]);
  }
  const editable = attributes
    .filter(([, a]) => !isSystemAttribute(a.logicalName) && !a.isRowVersion)
    .filter(([, a]) => getTypeInfo(a).name !== 'binary')
    .map(([key, a]) => model.field(key, a));
  return oneTab(model.title(entity), [oneSection('first', editable)]);
}

const SYSTEM_ATTRIBUTES = ['modifiedon', 'createdon', 'modifiedbyid', 'createdbyid', 'ownerid'];

/** Attributes the server fills in itself. */
export const isSystemAttribute = (logicalName: string): boolean =>
  SYSTEM_ATTRIBUTES.includes(logicalName);

export interface FormOptions {
  /** Leave out to use the first form. */
  formName?: string;
  user?: { roles: string[] } | null;
  defaultForm?: Preset['defaultForm'];
}

const getDialogForms = (entity: EntityDefinition, forms: unknown): string[] =>
  entriesOf(forms)
    .filter(([key, form]) => form.type === 'Modal' && entity.forms?.[key])
    .map(([key]) => key);

/**
 * The forms a lookup makes a new record with: those it names, or else the entity's own first one.
 * Empty when there are none, and the entity's first form is used.
 */
export function getDialogFormNames(
  entity: EntityDefinition,
  lookup: AttributeDefinition,
): string[] {
  const named = getDialogForms(entity, getTypeInfo(lookup).props.forms);
  return named.length > 0 ? named : getDialogForms(entity, entity.forms).slice(0, 1);
}

/** Resolve a manifest form to tabs, columns, sections, fields and related lists. */
export function buildFormModel(
  model: EntityModel,
  entity: EntityDefinition,
  options: FormOptions = {},
): FormModel {
  const { formName = Object.keys(entity.forms ?? {})[0] } = options;
  const { user = null, defaultForm = 'editableAttributes' } = options;
  const form = entity.forms?.[formName];
  if (!form) return buildDefaultForm(model, entity, defaultForm);

  const attributes = model.attributes(entity);
  const placed = Object.entries((form.columns ?? {}) as unknown as Dictionary)
    .filter(([key, column]) => attributes[key] && column.visible !== false)
    .filter(([, column]) => isAllowed(column.roles as RoleRule | undefined, user))
    .map(([key, column]) => ({
      placement: column as Placement,
      field: model.field(key, attributes[key], column),
    }));
  const related = getRelated(model, entity, formName);

  const tabs = buildTabs(model, form.layout?.tabs, (tab, column, section) => ({
    fields: placed
      .filter(({ placement }) => matches(placement, tab, column, section))
      .map(({ field }) => field),
    related: related.filter((list) => matches(list, tab, column, section)),
  }));
  return {
    name: formName,
    tabs,
    ribbon: form.ribbon,
    buttons: { save: form.buttons?.save?.text ?? null, cancel: form.buttons?.cancel?.text ?? null },
    settings: form,
  };
}

type SectionContent = Pick<SectionModel, 'fields' | 'related'>;

/**
 * Tabs of a form or steps of a wizard.
 *
 * @param tabs - From the manifest.
 * @param getContent - What is in a section, from the names of its tab, column and itself.
 */
export const buildTabs = (
  { locale }: EntityModel,
  tabs: unknown,
  getContent: (tab: string, column: string, section: string, settings: Settings) => SectionContent,
): TabModel[] =>
  entriesOf(tabs)
    .filter(([, tab]) => tab.visible !== false)
    .map(([tabKey, tab]) => ({
      key: tabKey,
      title: localize(tab, 'title', locale) ?? tabKey,
      visibleOnCreate: tab.visibleOnCreate !== false,
      settings: tab,
      columns: entriesOf(tab.columns).map(([columnKey, column]) => ({
        key: columnKey,
        sections: entriesOf(column.sections).map(([sectionKey, section]) => ({
          key: sectionKey,
          title: localize(section, 'title', locale),
          settings: section,
          ...getContent(tabKey, columnKey, sectionKey, section),
        })),
      })),
    }));

/** Every field in some tabs. */
export const getFields = (tabs: TabModel[]): FieldModel[] =>
  tabs.flatMap((tab) => tab.columns.flatMap((c) => c.sections.flatMap((s) => s.fields)));
