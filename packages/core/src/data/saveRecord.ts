import type { IRecord } from '@eavfw/manifest';

import type { EntityModel } from '../model/EntityModel';
import { describeFailure, describeStatus, getFailureTexts } from './failures';
import { mapServerErrors, parseAnswer, readServerErrors } from './serverErrors';
import type { SaveErrors } from './serverErrors';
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
  const words = getFailureTexts(model);
  const url = `${baseUrl}/entities/${entity.collectionSchemaName}/records${recordId ? `/${encodeURIComponent(recordId)}` : ''}`;
  const init: RequestInit = {
    method: recordId ? 'PATCH' : 'POST',
    body: JSON.stringify(values),
    credentials: 'include',
  };
  try {
    const response = await fetch(url, onRequestInit ? onRequestInit(init) : init);
    const body = parseAnswer(await response.text());
    if (response.ok) {
      const id = (body as IRecord | undefined)?.id ?? recordId;
      if (id) return { ok: true, id };
      return failure(words.noId);
    }
    const serverErrors = readServerErrors(body);
    if (serverErrors.length > 0) {
      return { ok: false, errors: mapServerErrors(model, entityName, values, serverErrors) };
    }
    return failure(describeStatus(words, response.status));
  } catch (error) {
    return failure(describeFailure(words, error));
  }
}

const failure = (message: string): SaveResult => ({
  ok: false,
  errors: { fields: {}, general: [message] },
});
