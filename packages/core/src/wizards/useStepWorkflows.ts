import { useCallback, useEffect, useRef, useState } from 'react';

import type { Values } from '../data/values';
import { useEav } from '../EavProvider';
import { useMessages } from '../hooks/useMessages';
import { useReload } from '../hooks/useReload';
import { useWorkflow } from '../hooks/useWorkflow';
import type { TabModel } from '../model/types';
import { readAnswer, readMessage } from './wizardMessages';
import type { WizardMessage } from './wizardMessages';

export interface StepValues {
  /** As they are now, also right after a change. */
  getNewest: () => Values;
  change: (changes: Values) => void;
}

/** `leaving` a step, or `entering` the next one. */
export type StepWork = 'leaving' | 'entering' | null;

/** Key of the message that is shown while the next step gets ready. */
export const WORKING = 'working';

interface StepWorkflow {
  workflow?: string;
  message?: Record<string, unknown>;
}

const readWorkflow = (settings: unknown): StepWorkflow => (settings ?? {}) as StepWorkflow;

/** Runs the workflows of a wizard's steps, puts their values in the form, and says how it went. */
export function useStepWorkflows({ getNewest, change }: StepValues) {
  const { texts } = useEav();
  const words = texts.wizard;
  const run = useWorkflow();
  const reload = useReload();
  const { show } = useMessages();
  const [work, setWork] = useState<StepWork>(null);
  const [messages, setMessages] = useState<WizardMessage[]>([]);
  const waiting = useRef(new AbortController());
  useEffect(() => {
    waiting.current = new AbortController();
    return () => waiting.current.abort();
  }, []);

  /** Short notices are over the page, so they are still there when the wizard has closed. */
  const showAll = useCallback(
    (all: WizardMessage[], areOverPage: boolean) => {
      const isOver = ({ timeout }: WizardMessage) => areOverPage || timeout !== null;
      setMessages(all.filter((message) => !isOver(message)));
      for (const { key, intent, title, text, timeout } of all.filter(isOver)) {
        const options = { key: `wizard/${key}`, intent, title, text: text ?? undefined };
        show({ ...options, timeout: timeout ?? undefined });
      }
    },
    [show],
  );

  /** Gives null when it failed, or when the wizard was closed meanwhile. */
  const runFor = async (
    workflow: string,
    options: Parameters<typeof run>[1],
  ): Promise<{ messages: WizardMessage[] | null } | null> => {
    const { signal } = waiting.current;
    const result = await run(workflow, { ...options, signal });
    if (signal.aborted) return null;
    if (!result.ok) {
      const failed = { intent: 'error', title: words.failed, message: result.reason };
      setMessages([readMessage('failed', failed)]);
      return null;
    }
    const answer = readAnswer(result.actions);
    answer.values.forEach(change);
    if (options?.payload) change(result.body);
    void reload();
    return answer;
  };

  /**
   * @param workflow - Of the button. Leave out for the one the step runs whatever the button.
   * @returns What to say afterwards, or null to stay on the step.
   */
  const leave = async (
    step: TabModel,
    trigger: string,
    workflow = readWorkflow(step.settings.onTransitionOut).workflow,
  ): Promise<WizardMessage[] | null> => {
    setMessages([]);
    if (!workflow) return [];
    setWork('leaving');
    const answer = await runFor(workflow, { trigger, values: getNewest() });
    setWork(null);
    return answer && (answer.messages ?? []);
  };

  const enter = async (step: TabModel, trigger: string): Promise<void> => {
    const { workflow, message } = readWorkflow(step.settings.onTransitionIn);
    if (!workflow) return;
    setWork('entering');
    const working = readMessage(WORKING, {
      title: words.moment,
      message: words.working,
      ...message,
    });
    setMessages((old) => [...old, working]);
    const answer = await runFor(workflow, { trigger, payload: getNewest() });
    setWork(null);
    if (!answer) return;
    if (answer.messages) showAll(answer.messages, false);
    else setMessages((old) => old.filter((shown) => shown !== working));
  };

  return {
    work,
    messages,
    showAll,
    closeMessage: (key: string) => setMessages((old) => old.filter((one) => one.key !== key)),
    leave,
    enter,
  };
}
