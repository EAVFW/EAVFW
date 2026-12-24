import type { FailureTexts } from '../words/failureWords';
import { englishFailures } from '../words/failureWords';
import { AnswerError, describeFailure } from './failures';
import { wait } from './timers';
import type { Values } from './values';

export interface WorkflowRequest {
  /** Name or id. */
  workflow: string;
  /** What started it, e.g. `Manual`. */
  trigger: string;
  /** Leave out to send `values`. */
  payload?: Values;
  /** What a step of a wizard has been filled in with, in place of a payload. */
  values?: Values;
  /**
   * All that is sent, without a trigger around it. A workflow that is not run for a record gets
   * what is sent as its payload.
   */
  input?: Values;
  /** Run it for one record. Leave out for one that has none. */
  record?: { collection: string; id: string };
  baseUrl: string;
  onRequestInit?: (init: RequestInit) => RequestInit;
  /** Milliseconds between the questions to the server. */
  interval?: number;
  /** Stops the waiting. The workflow itself goes on. */
  signal?: AbortSignal;
  /** The reason given when it has run for half an hour. It is not asked for any more then. */
  tooSlow?: string;
  /** `texts.failures` of `useEav`, for when the server does not say why. English without it. */
  failures?: FailureTexts;
}

export interface WorkflowAction {
  type: string;
  body?: unknown;
}

export type WorkflowResult =
  | { ok: true; body: Values; actions: Record<string, WorkflowAction> }
  | { ok: false; reason: string };

interface WorkflowState {
  status?: string;
  failedReason?: string;
  body?: Values;
  actions?: Record<string, WorkflowAction>;
}

const INTERVAL = 1000;
const LONGEST = 30 * 60 * 1000;

/**
 * Starts a workflow and waits until the server says it has ended. Never throws: a server that does
 * not answer, and a `signal` that stops the waiting, give a reason.
 */
export async function runWorkflow(request: WorkflowRequest): Promise<WorkflowResult> {
  const {
    workflow,
    trigger,
    payload,
    values,
    input,
    record,
    baseUrl,
    interval = INTERVAL,
    signal,
  } = request;
  const runs = `/workflows/${encodeURIComponent(workflow)}/runs`;
  const place = record && `/entities/${record.collection}/records/${encodeURIComponent(record.id)}`;
  const ask = async <T>(path: string, init: RequestInit = {}): Promise<T> => {
    const full: RequestInit = { credentials: 'include', signal, ...init };
    const response = await fetch(`${baseUrl}${path}`, request.onRequestInit?.(full) ?? full);
    if (!response.ok) throw new AnswerError(response.status);
    return response.json();
  };
  try {
    const body = JSON.stringify(input ?? { trigger, payload, values });
    const { id } = await ask<{ id: string }>(`${place ?? ''}${runs}`, { method: 'POST', body });
    const run = `${runs}/${encodeURIComponent(id)}`;
    const end = Date.now() + LONGEST;
    while (!(await ask<{ completed?: boolean }>(`${run}/status`)).completed) {
      if (Date.now() > end) return { ok: false, reason: request.tooSlow ?? '' };
      await wait(interval);
    }
    const state = await ask<WorkflowState>(run);
    if (state.status?.toLowerCase() === 'failed') {
      return { ok: false, reason: state.failedReason ?? '' };
    }
    return { ok: true, body: state.body ?? {}, actions: state.actions ?? {} };
  } catch (error) {
    return { ok: false, reason: describeFailure(request.failures ?? englishFailures, error) };
  }
}
