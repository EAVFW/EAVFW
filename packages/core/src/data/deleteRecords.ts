import type { EntityModel } from '../model/EntityModel';
import { describeAnswer, describeFailure, getFailureTexts } from './failures';
import { parseAnswer } from './serverErrors';

export interface DeleteRequest {
  model: EntityModel;
  entityName: string;
  ids: string[];
  baseUrl: string;
  onRequestInit?: (init: RequestInit) => RequestInit;
}

/** A record that is as it was, and why. */
export interface RecordFailure {
  id: string;
  message: string;
}

/** Deletes each record on its own, so one failure does not stop the rest. Returns the failures. */
export async function deleteRecords(request: DeleteRequest): Promise<RecordFailure[]> {
  const { model, entityName, ids, baseUrl, onRequestInit } = request;
  const records = `${baseUrl}/entities/${model.get(entityName).collectionSchemaName}/records`;
  const init: RequestInit = { method: 'DELETE', credentials: 'include' };
  const results = await Promise.all(
    ids.map(async (id): Promise<RecordFailure | null> => {
      try {
        const response = await fetch(
          `${records}/${encodeURIComponent(id)}`,
          onRequestInit ? onRequestInit(init) : init,
        );
        if (response.ok) return null;
        const body = parseAnswer(await response.text());
        return { id, message: describeAnswer(model, response.status, body) };
      } catch (error) {
        return { id, message: describeFailure(getFailureTexts(model), error) };
      }
    }),
  );
  return results.filter((result): result is RecordFailure => result !== null);
}
