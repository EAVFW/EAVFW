import type { IRecord } from '@eavfw/manifest';

import { omit } from '../data/omit';
import type { Values } from '../data/values';
import { entriesOf } from '../model/EntityModel';
import type { EntityModel } from '../model/EntityModel';
import { getFields } from '../model/formModel';
import type { FieldModel, Settings } from '../model/types';
import { readWorkflowInput } from '../model/workflowInput';
import type { WorkflowMetadata } from '../model/workflowInput';

/** A section of a wizard that says with a JSON schema what it asks for. */
export interface SchemaSection {
  /**
   * Its values are an object of this name, and its fields are named after it, e.g. `sender/city`.
   * Empty when they are among the others.
   */
  group: string;
  fields: FieldModel[];
  /** By the names in the schema. */
  defaults: Values;
  /** Between what the fields show and what the schema describes, by the names in the schema. */
  toStored: (shown: Values) => Values;
  toShown: (stored: Values) => Values;
}

/** @returns Null when the schema has no properties. */
export function readSchemaSection(model: EntityModel, section: Settings): SchemaSection | null {
  const metadata = section as WorkflowMetadata;
  const input = readWorkflowInput(model, metadata, null);
  if (!input) return null;
  const group = typeof section.logicalName === 'string' ? section.logicalName : '';
  return {
    group,
    fields: getFields(input.form.tabs).map((field) => ({
      ...field,
      logicalName: toFieldName(group, field.logicalName),
    })),
    defaults: Object.fromEntries(
      Object.entries(input.defaults).filter(([, value]) => value !== null),
    ),
    toStored: input.toPayload,
    toShown: (stored) => {
      const shown = readWorkflowInput(model, metadata, stored as IRecord)?.defaults ?? {};
      return pick(shown, Object.keys(stored));
    },
  };
}

/** Every section of the steps that has a schema. */
export const findSchemaSections = (model: EntityModel, steps: unknown): SchemaSection[] =>
  entriesOf(steps).flatMap(([, { columns }]) => findInColumns(model, columns));

const findInColumns = (model: EntityModel, columns: unknown): SchemaSection[] =>
  entriesOf(columns).flatMap(([, { sections }]) =>
    entriesOf(sections).flatMap(([, section]) => {
      const own = section.schema ? readSchemaSection(model, section) : null;
      return [...(own ? [own] : []), ...findInColumns(model, section.columns)];
    }),
  );

/** What the form starts with, by the names of its fields. */
export const getSchemaDefaults = (sections: SchemaSection[]): Values =>
  Object.assign({}, ...sections.map(({ group, defaults }) => toFieldNames(group, defaults)));

/** The values of the form as workflows and panels see them. */
export const toStoredValues = (sections: SchemaSection[], values: Values): Values =>
  sections.reduce((stored, { group, fields, toStored }) => {
    const names = fields.map(({ logicalName }) => logicalName);
    const start = group ? group.length + 1 : 0;
    const shown = Object.entries(pick(stored, names)).map(([name, value]) => [
      name.slice(start),
      value,
    ]);
    const own = toStored(Object.fromEntries(shown));
    return mergeValues(omit(stored, ...names), group ? { [group]: own } : own);
  }, values);

/** The other way. Changes may have some of the values only. */
export const toShownValues = (sections: SchemaSection[], changes: Values): Values =>
  sections.reduce((shown, { group, fields, toShown }) => {
    const stored = group ? shown[group] : shown;
    if (!isObject(stored)) return shown;
    const names = fields.map(({ key }) => key);
    const others = omit(stored, ...names);
    return {
      ...(group ? { ...shown, [group]: others } : others),
      ...toFieldNames(group, toShown(pick(stored, names))),
    };
  }, changes);

/** Objects are put together, and anything else is replaced. */
export const mergeValues = (old: Values, changes: Values): Values => ({
  ...old,
  ...Object.fromEntries(
    Object.entries(changes).map(([name, value]) => {
      const before = old[name];
      return [name, isObject(before) && isObject(value) ? mergeValues(before, value) : value];
    }),
  ),
});

const toFieldName = (group: string, name: string): string => (group ? `${group}/${name}` : name);

const toFieldNames = (group: string, values: Values): Values =>
  Object.fromEntries(
    Object.entries(values).map(([name, value]) => [toFieldName(group, name), value]),
  );

export const pick = (values: Values, names: string[]): Values =>
  Object.fromEntries(names.filter((name) => name in values).map((name) => [name, values[name]]));

const isObject = (value: unknown): value is Values =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
