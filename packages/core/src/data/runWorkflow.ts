import { wait } from './timers';
import type { Values } from './values';

export interface WorkflowRequest {
  /** Name or id. */
  workflow: string;
  /** What started it, e.g. `Manual`. */
  trigger: string;
  payload: Values;
  /** Run it for one record. Leave out for one that has none. */
  record?: { collection: string; id: string };
  baseUrl: string;
  onRequestInit?: (init: RequestInit) => RequestInit;
  /** Milliseconds between the questions to the server. */
  interval?: number;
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

/** Starts a workflow and waits until the server says it has ended. Never throws. */
export async function runWorkflow(request: WorkflowRequest): Promise<WorkflowResult> {
  const { workflow, trigger, payload, record, baseUrl, interval = INTERVAL } = request;
  const runs = `/workflows/${encodeURIComponent(workflow)}/runs`;
  const place = record && `/entities/${record.collection}/records/${encodeURIComponent(record.id)}`;
  const ask = async <T>(path: string, init: RequestInit = {}): Promise<T> => {
    const full: RequestInit = { credentials: 'include', ...init };
    const response = await fetch(`${baseUrl}${path}`, request.onRequestInit?.(full) ?? full);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.json();
  };
  try {
    const body = JSON.stringify({ trigger, payload });
    const { id } = await ask<{ id: string }>(`${place ?? ''}${runs}`, { method: 'POST', body });
    const run = `${runs}/${encodeURIComponent(id)}`;
    while (!(await ask<{ completed?: boolean }>(`${run}/status`)).completed) await wait(interval);
    const state = await ask<WorkflowState>(run);
    if (state.status?.toLowerCase() === 'failed') {
      return { ok: false, reason: state.failedReason ?? '' };
    }
    return { ok: true, body: state.body ?? {}, actions: state.actions ?? {} };
  } catch (error) {
    return { ok: false, reason: error instanceof Error ? error.message : String(error) };
  }
}
