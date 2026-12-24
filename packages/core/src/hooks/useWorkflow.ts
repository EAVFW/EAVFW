import { useCallback } from 'react';
import { useClientContext, useJsonFetcher } from '@eavfw/manifest';

import { runWorkflow } from '../data/runWorkflow';
import type { WorkflowResult } from '../data/runWorkflow';
import type { Values } from '../data/values';
import { useEav } from '../EavProvider';
import { useTask } from './useTask';

export interface WorkflowOptions {
  /** Leave out for `Manual`. */
  trigger?: string;
  payload?: Values;
  /** Run it for one record. */
  record?: { entityName: string; id: string };
}

/**
 * Starts a workflow and waits for its result, with the progress bar on.
 *
 * @example
 * ```ts
 * const run = useWorkflow();
 * const result = await run('SendInvoice', { record: { entityName: 'order', id } });
 * if (!result.ok) show({ key: 'invoice', intent: 'error', title: result.reason });
 * ```
 */
export function useWorkflow(): (
  workflow: string,
  options?: WorkflowOptions,
) => Promise<WorkflowResult> {
  const { model } = useEav();
  const { onRequestInit } = useClientContext();
  const [baseUrl] = useJsonFetcher();
  const runTask = useTask();
  return useCallback(
    (workflow, { trigger = 'Manual', payload = {}, record } = {}) =>
      runTask(() =>
        runWorkflow({
          workflow,
          trigger,
          payload,
          record: record && {
            collection: model.get(record.entityName).collectionSchemaName,
            id: record.id,
          },
          baseUrl,
          onRequestInit,
        }),
      ),
    [model, onRequestInit, baseUrl, runTask],
  );
}
