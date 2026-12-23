import type { EntityDefinition } from '@eavfw/manifest';

import { EntityModel, getTypeInfo, localize } from './EntityModel';
import type { ColumnModel, FieldModel, FormModel, RelatedModel, SectionModel } from './types';

interface Placement {
  tab?: string;
  column?: string;
  section?: string;
}

type Dictionary = Record<string, Record<string, unknown>>;

const isExpression = (value: unknown): boolean => typeof value === 'string' && value.includes('@');

const sameKey = (a: unknown, b: unknown): boolean =>
  String(a ?? '').toLowerCase() === String(b ?? '').toLowerCase();

const matches = (placement: Placement, tab: string, column: string, section: string): boolean =>
  sameKey(placement.tab, tab) &&
  sameKey(placement.column, column) &&
  sameKey(placement.section, section);

function getRelated(
  model: EntityModel,
  entity: EntityDefinition,
  formName: string,
): Array<RelatedModel & Placement> {
  const targets = [entity.logicalName, entity.TPT && model.get(entity.TPT).logicalName];
  const related: Array<RelatedModel & Placement> = [];
  for (const candidate of model.entities) {
    for (const attribute of Object.values(candidate.attributes)) {
      const { name, props } = getTypeInfo(attribute);
      if (name !== 'lookup' || !props.forms || props.split || props.inline) continue;
      const target = model.find(String(props.referenceType));
      if (!target || !targets.includes(target.logicalName)) continue;
      for (const [key, form] of Object.entries(props.forms as Dictionary)) {
        if (form.type !== 'Main' || (key !== formName && form.name !== formName)) continue;
        related.push({
          key: `${candidate.logicalName}.${attribute.logicalName}`,
          entityName: candidate.logicalName,
          title: model.title(candidate, true),
          lookupName: attribute.logicalName,
          viewName: form.view as string | undefined,
          filter: form.filter as string | undefined,
          tab: form.tab as string,
          column: form.column as string,
          section: form.section as string,
        });
      }
    }
  }
  return related;
}

/** Entities without a form still get one: every editable attribute in one section. */
function buildDefaultForm(model: EntityModel, entity: EntityDefinition): FormModel {
  const fields = Object.entries(model.attributes(entity))
    .filter(([, a]) => !isSystemAttribute(a.logicalName) && !a.isPrimaryKey && !a.isRowVersion)
    .filter(([, a]) => getTypeInfo(a).name !== 'binary')
    .map(([key, a]) => model.field(key, a));
  const section: SectionModel = { key: 'default', fields, related: [] };
  const column: ColumnModel = { key: 'default', sections: [section] };
  return {
    name: 'default',
    tabs: [{ key: 'default', title: model.title(entity), columns: [column] }],
    unsupported: [],
  };
}

const SYSTEM_ATTRIBUTES = ['modifiedon', 'createdon', 'modifiedbyid', 'createdbyid', 'ownerid'];

/** Attributes the server fills in itself. */
export const isSystemAttribute = (logicalName: string): boolean =>
  SYSTEM_ATTRIBUTES.includes(logicalName);

/** Resolve a manifest form to tabs, columns, sections, fields and related lists. */
export function buildFormModel(
  model: EntityModel,
  entity: EntityDefinition,
  formName = Object.keys(entity.forms ?? {})[0],
): FormModel {
  const form = entity.forms?.[formName];
  if (!form) return buildDefaultForm(model, entity);

  const attributes = model.attributes(entity);
  const unsupported = new Set<string>();
  const placed: Array<{ placement: Placement; field: FieldModel }> = [];

  for (const [key, raw] of Object.entries((form.columns ?? {}) as unknown as Dictionary)) {
    const attribute = attributes[key];
    if (!attribute) {
      unsupported.add(`${key}: no such attribute`);
      continue;
    }
    if (raw.visible === false) continue;
    for (const property of ['visible', 'readonly', 'disabled', 'required', 'schema']) {
      if (isExpression(raw[property]) || (property === 'schema' && raw.schema)) {
        unsupported.add(`${key}: ${property}`);
      }
    }
    placed.push({ placement: raw as Placement, field: model.field(key, attribute, raw) });
  }

  const related = getRelated(model, entity, formName);
  const used = new Set<FieldModel>();

  const tabs = Object.entries((form.layout?.tabs ?? {}) as unknown as Dictionary)
    .filter(([, tab]) => tab.visible !== false)
    .map(([tabKey, tab]) => {
      if (isExpression(tab.visible)) unsupported.add(`${tabKey}: visible`);
      const columns = Object.entries((tab.columns ?? {}) as Dictionary).map(
        ([columnKey, column]) => ({
          key: columnKey,
          sections: Object.entries((column.sections ?? {}) as Dictionary)
            .map(([sectionKey, section]) => {
              if (section.control) unsupported.add(`${sectionKey}: control ${section.control}`);
              const fields = placed
                .filter((f) => matches(f.placement, tabKey, columnKey, sectionKey))
                .map((f) => f.field);
              fields.forEach((f) => used.add(f));
              return {
                key: sectionKey,
                title: localize(section, 'title', model.locale),
                fields,
                related: related.filter((r) => matches(r, tabKey, columnKey, sectionKey)),
              };
            })
            .filter((s) => s.fields.length + s.related.length > 0),
        }),
      );
      return {
        key: tabKey,
        title: localize(tab, 'title', model.locale) ?? tabKey,
        columns: columns.filter((c) => c.sections.length > 0),
      };
    })
    .filter((tab) => tab.columns.length > 0);

  for (const { field } of placed) {
    if (!used.has(field)) unsupported.add(`${field.key}: not placed in the layout`);
  }
  return { name: formName, tabs, unsupported: [...unsupported] };
}
