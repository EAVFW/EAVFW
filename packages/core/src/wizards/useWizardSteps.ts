import { useMemo, useState } from 'react';

import { useRecordForm } from '../data/useRecordForm';
import type { RecordFormState } from '../data/useRecordForm';
import { useEav } from '../EavProvider';
import { entriesOf } from '../model/EntityModel';
import type { TabModel } from '../model/types';
import { buildWizard } from './wizardModel';

export interface WizardAction {
  key: string;
  label: string;
}

export interface WizardState {
  title: string;
  /** What has been filled in, with the rules of the manifest applied. */
  form: RecordFormState;
  steps: TabModel[];
  step: TabModel | null;
  /** The buttons of the step: its own, or Next. The last step has Finish. */
  actions: WizardAction[];
  /** Checks the step, then goes on. After the last one it calls `onFinish`. */
  goOn: (action: string) => void;
  /** Only to a step that has been done. */
  goBackTo: (stepKey: string) => void;
}

export interface WizardOptions {
  entityName: string;
  wizardName: string;
  onFinish: () => void;
}

/** Runs a wizard of the manifest. Knows nothing about how it looks. */
export function useWizardSteps({ entityName, wizardName, onFinish }: WizardOptions): WizardState {
  const { model, user, texts } = useEav();
  const wizard = useMemo(
    () => buildWizard(model, entityName, wizardName, user),
    [model, entityName, wizardName, user],
  );
  const form = useRecordForm({ entityName, form: wizard.form, isDraft: true });
  const [stepKey, setStepKey] = useState<string | null>(null);
  const steps = form.tabs;
  const index = Math.max(
    0,
    steps.findIndex(({ key }) => key === stepKey),
  );
  const step = steps[index] ?? null;
  const isLast = index >= steps.length - 1;
  const own = entriesOf(step?.settings.actions).map(([key, { text }]) => ({
    key,
    label: String(text ?? key),
  }));
  const standard = isLast ? texts.wizard.finish : texts.wizard.next;
  return {
    title: wizard.title,
    form,
    steps,
    step,
    actions: own.length > 0 ? own : [{ key: 'next', label: standard }],
    goOn: () => {
      if (step && form.check([step])) return;
      if (isLast) onFinish();
      else setStepKey(steps[index + 1].key);
    },
    goBackTo: (key) => {
      if (steps.findIndex((other) => other.key === key) < index) setStepKey(key);
    },
  };
}
