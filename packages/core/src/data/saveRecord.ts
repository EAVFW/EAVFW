import type { IRecord } from '@eavfw/manifest';

import type { EntityModel } from '../model/EntityModel';

export type Values = Record<string, unknown>;

export type FieldErrors = Record<string, string[]>;

export interface SaveErrors {
  fields: FieldErrors;
  /** Errors that belong to the record as a whole. */
  general: string[];
}

export type SaveResult = { ok: true; id: string } | { ok: false; errors: SaveErrors };

interface ServerError {
  Error?: string;
  Code?: string;
  ErrorArgs?: unknown[];
  AttributeSchemaName?: string;
  EntityCollectionSchemaName?: string;
}

export const isEmpty = (value: unknown): boolean =>
  value === undefined || value === null || value === '';

/** Same value for the user, so editing back to the original is not a change. */
export const isSameValue = (a: unknown, b: unknown): boolean => (isEmpty(a) ? isEmpty(b) : a === b);

const format = (template: string, args: unknown[] = []): string =>
  template.replace(/\{(\d+)\}/g, (match, index) => String(args[Number(index)] ?? match));

/** Translate the server's validation errors and attach them to their fields. */
export function mapServerErrors(
  model: EntityModel,
  entityName: string,
  serverErrors: ServerError[],
): SaveErrors {
  const errors: SaveErrors = { fields: {}, general: [] };
  const messages = (model.manifest as unknown as Record<string, unknown>).errorMessages as
    | Record<string, Record<string, string>>
    | undefined;
  for (const error of serverErrors) {
    const template = error.Code ? messages?.[model.locale]?.[error.Code] : undefined;
    const text = template
      ? format(template, error.ErrorArgs)
      : (error.Error ?? error.Code ?? 'Unknown error');
    const target = error.EntityCollectionSchemaName
      ? model.getByCollection(error.EntityCollectionSchemaName)
      : model.get(entityName);
    const name = error.AttributeSchemaName?.toLowerCase();
    const attribute =
      target?.logicalName === entityName.toLowerCase()
        ? Object.values(model.attributes(target)).find(
            (a) => a.logicalName === name || a.schemaName.toLowerCase() === name,
          )
        : undefined;
    if (attribute) (errors.fields[attribute.logicalName] ??= []).push(text);
    else errors.general.push(text);
  }
  return errors;
}

export interface SaveRequest {
  model: EntityModel;
  entityName: string;
  recordId?: string;
  /** Only changed fields when updating; everything when creating. */
  values: Values;
  baseUrl: string;
  onRequestInit?: (init: RequestInit) => RequestInit;
}

export async function saveRecord(request: SaveRequest): Promise<SaveResult> {
  const { model, entityName, recordId, values, baseUrl, onRequestInit } = request;
  const entity = model.get(entityName);
  const url = `${baseUrl}/entities/${entity.collectionSchemaName}/records${recordId ? `/${encodeURIComponent(recordId)}` : ''}`;
  const init: RequestInit = {
    method: recordId ? 'PATCH' : 'POST',
    body: JSON.stringify(values),
    credentials: 'include',
  };
  try {
    const response = await fetch(url, onRequestInit ? onRequestInit(init) : init);
    const text = await response.text();
    const body = parse(text);
    if (response.ok) {
      const id = (body as IRecord | undefined)?.id ?? recordId;
      if (id) return { ok: true, id };
      return failure('The server saved the record but did not return its id.');
    }
    const serverErrors = (body as { errors?: ServerError[] } | undefined)?.errors;
    if (Array.isArray(serverErrors) && serverErrors.length > 0) {
      return { ok: false, errors: mapServerErrors(model, entityName, serverErrors) };
    }
    return failure(`HTTP ${response.status}`);
  } catch (error) {
    return failure(error instanceof Error ? error.message : String(error));
  }
}

const failure = (message: string): SaveResult => ({
  ok: false,
  errors: { fields: {}, general: [message] },
});

function parse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}
