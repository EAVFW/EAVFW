import type { WorkflowAction } from '../data/runWorkflow';
import type { Values } from '../data/values';
import type { MessageProps } from '../kit';
import { entriesOf } from '../model/EntityModel';
import type { Settings } from '../model/types';

/** Something a wizard says, in the drawer or over the page. */
export interface WizardMessage {
  key: string;
  intent: MessageProps['intent'];
  title: string;
  text: string | null;
  /** HTML the user can ask for. */
  details: string | null;
  /** Milliseconds. With one it is a short notice over the page. */
  timeout: number | null;
}

const TOAST_TIME = 10000;

/** A message as the manifest or a workflow writes it. */
export function readMessage(key: string, settings: Settings): WizardMessage {
  const { intent, title, message, detailedMessage, toast } = settings;
  const { timeout } = (toast ?? {}) as { timeout?: number };
  return {
    key,
    intent: (intent as WizardMessage['intent'] | undefined) ?? 'info',
    title: String(title ?? ''),
    text: toText(message),
    details: toText(detailedMessage),
    timeout: toast ? (timeout ?? TOAST_TIME) : null,
  };
}

const toText = (text: unknown): string | null => (text ? String(text) : null);

export interface WizardAnswer {
  values: Values[];
  /** Null when it says nothing new. */
  messages: WizardMessage[] | null;
}

/** What a workflow wants to change in the wizard that started it. */
export function readAnswer(actions: Record<string, WorkflowAction>): WizardAnswer {
  const bodies = Object.values(actions)
    .filter(({ type }) => type === 'UpdateWizardContext')
    .map(({ body }) => (body ?? {}) as { values?: Values; messages?: Settings });
  const said = bodies.flatMap(({ messages }) => (messages ? [messages] : []));
  return {
    values: bodies.flatMap(({ values }) => (values ? [values] : [])),
    messages:
      said.length > 0
        ? said.flatMap((messages) =>
            entriesOf(messages).map(([key, message]) => readMessage(key, message)),
          )
        : null,
  };
}
