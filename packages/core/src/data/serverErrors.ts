import type { EntityDefinition } from '@eavfw/manifest';

import type { EntityModel } from '../model/EntityModel';
import type { FieldModel } from '../model/types';
import { getLookupDraft } from './formEdits';
import type { Values } from './values';

export type FieldErrors = Record<string, string[]>;

export interface SaveErrors {
  fields: FieldErrors;
  /** Errors that belong to the record as a whole. */
  general: string[];
}

export interface ServerError {
  Error?: string;
  Code?: string;
  ErrorArgs?: unknown[];
  AttributeSchemaName?: string;
  EntityCollectionSchemaName?: string;
}

const format = (template: string, args: unknown[] = []): string =>
  template.replace(/\{(\d+)\}/g, (match, index) => String(args[Number(index)] ?? match));

function getText(model: EntityModel, { Code, Error: text, ErrorArgs }: ServerError): string {
  const messages = (model.manifest as unknown as Record<string, unknown>).errorMessages as
    | Record<string, Record<string, string>>
    | undefined;
  const template = Code ? messages?.[model.locale]?.[Code] : undefined;
  return template ? format(template, ErrorArgs) : (text ?? Code ?? 'Unknown error');
}

interface PlacedError {
  field: FieldModel;
  text: string;
}

/** The entity itself or the one it extends, since a record of it has the fields of both. */
function isAbout(model: EntityModel, entity: EntityDefinition, collection?: string): boolean {
  const reported = collection && model.getByCollection(collection);
  return (
    !!reported && (reported === entity || (!!entity.TPT && reported === model.get(entity.TPT)))
  );
}

/** The field with the error, or the lookups with a new record that has it. */
function findPlaces(
  model: EntityModel,
  entity: EntityDefinition,
  values: Values,
  error: ServerError,
): PlacedError[] {
  const { AttributeSchemaName: name, EntityCollectionSchemaName: collection } = error;
  const field = name ? model.findField(entity, name) : undefined;
  if (field && (!collection || isAbout(model, entity, collection))) {
    return [{ field, text: getText(model, error) }];
  }
  if (!collection) return [];
  return getDrafts(model, entity, values).flatMap(({ lookup, target, draft }) => {
    const places = findPlaces(model, target, draft, error);
    if (places.length === 0 && isAbout(model, target, collection)) {
      return [{ field: lookup, text: getText(model, error) }];
    }
    return places.map((place) => ({ field: lookup, text: `${place.field.label}: ${place.text}` }));
  });
}

function getDrafts(model: EntityModel, entity: EntityDefinition, values: Values) {
  return Object.entries(model.attributes(entity)).flatMap(([key, attribute]) => {
    const lookup = model.field(key, attribute);
    const draft = getLookupDraft(values, lookup);
    if (!draft || !lookup.lookupEntity) return [];
    return [{ lookup, target: model.get(lookup.lookupEntity), draft }];
  });
}

/**
 * Translate the server's validation errors and attach them to their fields. An error in a new
 * record that was sent along belongs to the lookup it was made from, and names its own field.
 */
export function mapServerErrors(
  model: EntityModel,
  entityName: string,
  values: Values,
  serverErrors: ServerError[],
): SaveErrors {
  const errors: SaveErrors = { fields: {}, general: [] };
  for (const error of serverErrors) {
    const places = findPlaces(model, model.get(entityName), values, error);
    for (const { field, text } of places) (errors.fields[field.logicalName] ??= []).push(text);
    if (places.length === 0) errors.general.push(getText(model, error));
  }
  return errors;
}

/** Why the server said no, in words. Empty when its answer does not say. */
export function readReasons(model: EntityModel, answer: string): string[] {
  try {
    const { errors } = JSON.parse(answer) as { errors?: ServerError[] };
    return Array.isArray(errors) ? errors.map((error) => getText(model, error)) : [];
  } catch {
    return [];
  }
}
