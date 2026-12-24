import type { WorkflowMetadata } from '../model/workflowInput';
import { AnswerError } from './failures';

export interface MetadataRequest {
  /** Name or id. */
  workflow: string;
  baseUrl: string;
  onRequestInit?: (init: RequestInit) => RequestInit;
  signal?: AbortSignal;
}

/** What a workflow must know before it starts. An empty answer means that it asks for nothing. */
export async function fetchWorkflowMetadata(request: MetadataRequest): Promise<WorkflowMetadata> {
  const { workflow, baseUrl, onRequestInit, signal } = request;
  const init: RequestInit = { credentials: 'include', signal };
  const address = `${baseUrl}/workflows/${encodeURIComponent(workflow)}/metadata`;
  const response = await fetch(address, onRequestInit?.(init) ?? init);
  if (!response.ok) throw new AnswerError(response.status);
  const text = await response.text();
  return text.trim() ? JSON.parse(text) : {};
}
