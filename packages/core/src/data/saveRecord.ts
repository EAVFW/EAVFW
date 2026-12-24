import type { IRecord } from '@eavfw/manifest';

import type { EntityModel } from '../model/EntityModel';
import { getReason } from './getReason';
import { mapServerErrors } from './serverErrors';
import type { SaveErrors, ServerError } from './serverErrors';
import type { Values } from './values';

export type SaveResult = { ok: true; id: string } | { ok: false; errors: SaveErrors };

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
      return { ok: false, errors: mapServerErrors(model, entityName, values, serverErrors) };
    }
    return failure(`HTTP ${response.status}`);
  } catch (error) {
    return failure(getReason(error));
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
