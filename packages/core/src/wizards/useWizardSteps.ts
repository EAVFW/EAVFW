import { useEffect, useMemo, useRef, useState } from 'react';

import { NO_VALUES, pick } from '../data/objects';
import { useRecordForm } from '../data/useRecordForm';
import type { RecordFormState } from '../data/useRecordForm';
import type { Values } from '../data/values';
import { useEav } from '../EavProvider';
import { useExpressionScope } from '../hooks/useExpressionScope';
import { entriesOf, localize } from '../model/EntityModel';
import { getFields } from '../model/formModel';
import type { TabModel } from '../model/types';
import { applyRules } from '../rules/applyRules';
import { mergeValues, toShownValues, toStoredValues } from './schemaSections';
import { useStepWorkflows } from './useStepWorkflows';
import type { StepWork } from './useStepWorkflows';
import type { WizardMessage } from './wizardMessages';
import { buildWizard } from './wizardModel';

export interface WizardAction {
  key: string;
  label: string;
}

export interface WizardState {
  title: string;
  /** What has been filled in, with the rules of the manifest applied. */
  form: RecordFormState;
  /** What has been filled in, as workflows see it. */
  values: Values;
  /** `values` as they are now, and not as drawn. */
  getValues: () => Values;
  /** Some of the values, e.g. from a panel. */
  setValues: (changes: Values) => void;
  steps: TabModel[];
  step: TabModel | null;
  /** The buttons of the step: its own, or Next. The last step has Finish. */
  actions: WizardAction[];
  /** The key of the button whose workflow is running. */
  runningAction: string | null;
  /** Null when no workflow is running. */
  work: StepWork;
  messages: WizardMessage[];
  closeMessage: (key: string) => void;
  /**
   * Checks the step, runs its workflow, and goes on. After the last one it calls `onFinish`. Stays
   * on the step when the workflow fails.
   */
  goOn: (action: string) => Promise<void>;
  /** Only to a step that has been done. */
  goBackTo: (stepKey: string) => void;
}

export interface WizardOptions {
  entityName: string;
  wizardName: string;
  onFinish: () => void;
}

/** What a workflow is told when the user has pressed no button of the manifest's. */
const NEXT = 'Next';
const OPENED = 'setWizard';

/** Runs a wizard of the manifest. Knows nothing about how it looks. */
export function useWizardSteps({ entityName, wizardName, onFinish }: WizardOptions): WizardState {
  const { model, user, texts } = useEav();
  const wizard = useMemo(
    () => buildWizard(model, entityName, wizardName, user),
    [model, entityName, wizardName, user],
  );
  const { schemas, defaults } = wizard;
  const form = useRecordForm({ entityName, form: wizard.form, defaults, isDraft: true });
  const scope = useExpressionScope(NO_VALUES);
  const [stepKey, setStepKey] = useState<string | null>(null);
  const [runningAction, setRunningAction] = useState<string | null>(null);

  const getValues = () => toStoredValues(schemas, form.getNewRecord());
  const setValues = (changes: Values) => {
    const shown = toShownValues(
      schemas,
      pick(mergeValues(getValues(), changes), Object.keys(changes)),
    );
    const fields = getFields(wizard.form.tabs).filter(({ logicalName }) => logicalName in shown);
    const names = fields.map(({ logicalName }) => logicalName);
    fields.forEach((field) => form.setValue(field, shown[field.logicalName]));
    form.setValues(
      Object.fromEntries(Object.entries(shown).filter(([name]) => !names.includes(name))),
    );
  };
  const workflows = useStepWorkflows({ getNewest: getValues, change: setValues });
  const { work, messages, showAll, closeMessage, leave, enter } = workflows;

  const steps = form.tabs;
  const index = Math.max(
    0,
    steps.findIndex(({ key }) => key === stepKey),
  );
  const step = steps[index] ?? null;
  const own = entriesOf(step?.settings.actions).map(([key, action]) => ({
    key,
    label: localize(action, 'text', model.locale) ?? key,
  }));
  const standard = index >= steps.length - 1 ? texts.wizard.finish : texts.wizard.next;

  const start = useRef(() => undefined as void);
  useEffect(() => {
    start.current = () => void (step && enter(step, OPENED));
  });
  useEffect(() => start.current(), []);

  /** By the values as they are when the workflow has run. */
  const findNext = (current: TabModel): TabModel | undefined => {
    const { tabs } = applyRules(wizard.form, { ...scope, values: form.getNewRecord() });
    return tabs[tabs.findIndex(({ key }) => key === current.key) + 1];
  };
  const goOn = async (action: string) => {
    if (!step || work || form.check([step])) return;
    setRunningAction(action);
    const button = Object.fromEntries(entriesOf(step.settings.actions))[action];
    const said = await leave(step, action, button?.workflow as string | undefined);
    setRunningAction(null);
    if (!said) return;
    const next = findNext(step);
    showAll(said, !next);
    if (!next) {
      onFinish();
      return;
    }
    setStepKey(next.key);
    await enter(next, action);
  };

  return {
    title: wizard.title,
    form,
    values: toStoredValues(schemas, form.values),
    getValues,
    setValues,
    steps,
    step,
    actions: own.length > 0 ? own : [{ key: NEXT, label: standard }],
    runningAction,
    work,
    messages,
    closeMessage,
    goOn,
    goBackTo: (key) => {
      if (!work && steps.findIndex((other) => other.key === key) < index) setStepKey(key);
    },
  };
}
