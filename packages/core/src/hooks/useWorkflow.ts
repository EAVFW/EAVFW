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
  /** In place of the payload, for a step of a wizard. */
  values?: Values;
  /** All that is sent, in place of a trigger with a payload. For a workflow without a record. */
  input?: Values;
  /** Run it for one record. */
  record?: { entityName: string; id: string };
  /** Stops the waiting. The workflow itself goes on. */
  signal?: AbortSignal;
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
  const { model, texts } = useEav();
  const { onRequestInit } = useClientContext();
  const [baseUrl] = useJsonFetcher();
  const runTask = useTask();
  return useCallback(
    (
      workflow,
      { trigger = 'Manual', values, payload = values ? undefined : {}, input, record, signal } = {},
    ) =>
      runTask(() =>
        runWorkflow({
          workflow,
          trigger,
          payload,
          values,
          input,
          record: record && {
            collection: model.get(record.entityName).collectionSchemaName,
            id: record.id,
          },
          baseUrl,
          onRequestInit,
          signal,
          tooSlow: texts.workflow.tooSlow,
          failures: texts.failures,
        }),
      ),
    [model, texts, onRequestInit, baseUrl, runTask],
  );
}
