import type { EntityDefinition } from '@eavfw/manifest';

import type { EntityModel } from '../model/EntityModel';
import { getMessage } from '../model/errorMessages';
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

const getText = (model: EntityModel, { Code, Error: text, ErrorArgs }: ServerError): string =>
  getMessage(model, { code: Code, text, args: ErrorArgs });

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

/** Undefined for an answer that is not JSON. */
export function parseAnswer(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/** What is in the `errors` of an answer. Empty when it does not say what is wrong. */
export function readServerErrors(body: unknown): ServerError[] {
  const { errors } = Object(body) as { errors?: unknown };
  if (!Array.isArray(errors)) return [];
  return errors.filter((error) => typeof error === 'object' && error !== null);
}

/** Why the server said no, in words. */
export const readReasons = (model: EntityModel, body: unknown): string[] =>
  readServerErrors(body).map((error) => getText(model, error));
