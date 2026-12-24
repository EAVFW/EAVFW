import { useEffect, useRef, useState } from 'react';
import { useJsonFetcher } from '@eavfw/manifest';

import type { Values } from '../data/values';
import { useEav } from '../EavProvider';
import { useAppInfo } from '../hooks/useAppInfo';
import { useCurrentList } from '../hooks/useCurrentList';
import { useCurrentRecord } from '../hooks/useCurrentRecord';
import { useMessages } from '../hooks/useMessages';
import { useReload } from '../hooks/useReload';
import { useTask } from '../hooks/useTask';
import { useWorkflow } from '../hooks/useWorkflow';
import { readWorkflowInput } from '../model/workflowInput';
import type { WorkflowInput, WorkflowMetadata } from '../model/workflowInput';

export interface WorkflowCommandState {
  /** Asks the server what the workflow must know. It starts at once when that is nothing. */
  open: () => Promise<void>;
  /** What to ask the user for. Null when nothing is asked. */
  input: WorkflowInput | null;
  /** Why it failed, to be shown beside the input. Without input it is a message on the page. */
  error: string | null;
  /** Starts it, waits for it, says how it went and shows the page anew. */
  start: (payload?: Values) => Promise<void>;
  /** Asks no more. A workflow that has started goes on, but nobody waits for it. */
  close: () => void;
  isBusy: boolean;
  /** On a form until its record has been saved, as there is no record to work on. */
  isDisabled: boolean;
}

/** @param title - What the workflow is called in messages. */
export interface WorkflowCommandOptions {
  /** Name or id. */
  workflow: string;
  title: string;
}

/**
 * Starts a workflow for the record of the page and the selected rows, with input first when it
 * needs some. Draw `input` with `useRecordForm`.
 *
 * @example
 * ```tsx
 * const send = useWorkflowCommand({ workflow: 'SendInvoice', title: 'Send invoice' });
 * useCommand({ key: 'send', label: 'Send', isBusy: send.isBusy, onRun: send.open });
 * return send.input && <MyInputForm input={send.input} onDone={send.start} onClose={send.close} />;
 * ```
 */
export function useWorkflowCommand(options: WorkflowCommandOptions): WorkflowCommandState {
  const { workflow, title } = options;
  const { model, texts } = useEav();
  const { entityName, recordId } = useAppInfo();
  const list = useCurrentList();
  const record = useCurrentRecord();
  const [baseUrl, fetchJson] = useJsonFetcher();
  const runTask = useTask();
  const run = useWorkflow();
  const reload = useReload();
  const { show } = useMessages();
  const [input, setInput] = useState<WorkflowInput | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const waiting = useRef<AbortController | null>(null);
  useEffect(() => () => waiting.current?.abort(), []);

  const key = `workflow:${workflow}`;
  const tellFailure = (text: string) =>
    input
      ? setError(text)
      : show({ key, intent: 'error', title: texts.workflow.failed(title), text });

  const start = async (payload: Values = {}): Promise<void> => {
    const waiter = new AbortController();
    waiting.current = waiter;
    setIsBusy(true);
    setError(null);
    const selection = list?.selectedIds.map((id) => ({ id, $type: list.entityName })) ?? [];
    const result = await run(workflow, {
      payload: { ...payload, selection },
      record: entityName && recordId ? { entityName, id: recordId } : undefined,
      signal: waiter.signal,
    });
    if (waiter.signal.aborted) return;
    setIsBusy(false);
    if (!result.ok) {
      tellFailure(result.reason);
      return;
    }
    setInput(null);
    show({ key, intent: 'success', title: texts.workflow.done(title), timeout: NOTICE });
    await reload();
  };

  return {
    open: async () => {
      setIsBusy(true);
      try {
        const address = `${baseUrl}/workflows/${encodeURIComponent(workflow)}/metadata`;
        const metadata: WorkflowMetadata = await runTask(() => fetchJson(address, {}));
        const [row = null, another] = list?.selectedRecords ?? [];
        const needed = readWorkflowInput(model, metadata, another ? null : row);
        setInput(needed);
        if (!needed) await start();
      } catch (error) {
        tellFailure(error instanceof Error ? error.message : String(error));
      } finally {
        setIsBusy(false);
      }
    },
    input,
    error,
    start,
    close: () => {
      waiting.current?.abort();
      setInput(null);
      setError(null);
      setIsBusy(false);
    },
    isBusy,
    isDisabled: record !== null && record.recordId === null,
  };
}

/** How long it is shown that all went well, in milliseconds. */
const NOTICE = 5000;
