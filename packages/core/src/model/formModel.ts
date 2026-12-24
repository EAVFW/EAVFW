import type { AttributeDefinition, EntityDefinition, FormDefinition } from '@eavfw/manifest';

import type { Preset } from '../preset';
import { entriesOf, EntityModel, getTypeInfo, localize } from './EntityModel';
import { oneSection, oneTab } from './oneTab';
import { getPointBack } from './pointBack';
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
      if (!['lookup', 'polylookup'].includes(name) || !references.some(isTarget)) return [];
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
  findRelatedForms(model, entity, formName).flatMap(
    ({ entity: candidate, attributeKey, attribute, form }) => {
      const pointBack = getPointBack(model, entity, model.field(attributeKey, attribute));
      if (!pointBack) return [];
      return {
        key: `${candidate.logicalName}.${attribute.logicalName}`,
        entityName: candidate.logicalName,
        title: model.title(candidate, true),
        pointBack,
        lookupName: attribute.logicalName,
        viewName: form.view as string | undefined,
        filter: form.filter as string | undefined,
        ribbon: form.ribbon,
        tab: form.tab as string,
        column: form.column as string,
        section: form.section as string,
      };
    },
  );

type Attributes = Array<[key: string, attribute: AttributeDefinition]>;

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
  /** Used in place of the entity's form of that name. */
  definition?: FormDefinition;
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

/** The first form when none is asked for. */
export const getFormName = (entity: EntityDefinition, formName?: string): string =>
  formName ?? Object.keys(entity.forms ?? {})[0];

export const getFormTitle = (form: object | undefined, locale: string): string | undefined =>
  localize(form, 'title', locale) ?? localize(form, 'name', locale);

/** The forms a record can be shown in, with their names in the language of the app. */
export const getMainForms = ({ locale }: EntityModel, entity: EntityDefinition) =>
  entriesOf(entity.forms)
    .filter(([, form]) => form.type === 'Main')
    .map(([key, form]) => ({
      key,
      label: getFormTitle(form, locale) ?? key,
    }));

/** Resolve a manifest form to tabs, columns, sections, fields and related lists. */
export function buildFormModel(
  model: EntityModel,
  entity: EntityDefinition,
  options: FormOptions = {},
): FormModel {
  const formName = getFormName(entity, options.formName);
  const { user = null, defaultForm = 'editableAttributes' } = options;
  const form = options.definition ?? entity.forms?.[formName];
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

type SectionContent = Pick<SectionModel, 'fields' | 'related' | 'columns'>;

/** What is in a section, from the names of its tab, column and itself. */
type GetContent = (
  tab: string,
  column: string,
  section: string,
  settings: Settings,
) => SectionContent;

/** Tabs of a form or steps of a wizard, from the manifest. */
export const buildTabs = (model: EntityModel, tabs: unknown, getContent: GetContent): TabModel[] =>
  entriesOf(tabs)
    .filter(([, tab]) => tab.visible !== false)
    .map(([key, tab]) => ({
      key,
      title: localize(tab, 'title', model.locale) ?? key,
      visibleOnCreate: tab.visibleOnCreate !== false,
      settings: tab,
      columns: buildColumns(model, key, tab.columns, getContent),
    }));

const buildColumns = (
  model: EntityModel,
  tabKey: string,
  columns: unknown,
  getContent: GetContent,
): ColumnModel[] =>
  entriesOf(columns).map(([columnKey, column]) => ({
    key: columnKey,
    sections: entriesOf(column.sections).map(([key, section]) => ({
      key,
      title: localize(section, 'title', model.locale),
      settings: section,
      ...getContent(tabKey, columnKey, key, section),
      ...(section.columns
        ? { columns: buildColumns(model, tabKey, section.columns, getContent) }
        : {}),
    })),
  }));

/** Every field in some tabs. */
export const getFields = (tabs: TabModel[]): FieldModel[] =>
  tabs.flatMap((tab) => getColumnFields(tab.columns));

const getColumnFields = (columns: ColumnModel[]): FieldModel[] =>
  columns.flatMap(({ sections }) =>
    sections.flatMap((section) => [...section.fields, ...getColumnFields(section.columns ?? [])]),
  );

/** The form without a demand for this field, whatever the manifest says of it. */
export const withOptionalField = (form: FormModel, name: string): FormModel => ({
  ...form,
  tabs: form.tabs.map((tab) => ({ ...tab, columns: tab.columns.map(makeOptional(name)) })),
});

const makeOptional =
  (name: string) =>
  (column: ColumnModel): ColumnModel => ({
    ...column,
    sections: column.sections.map((section) => ({
      ...section,
      columns: section.columns?.map(makeOptional(name)),
      fields: section.fields.map((field) =>
        field.logicalName === name ? { ...field, required: false } : field,
      ),
    })),
  });
