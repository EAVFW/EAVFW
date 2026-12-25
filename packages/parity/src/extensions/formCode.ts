import type { FormDefinition } from '@eavfw/manifest';

import type { AppSetup } from '../harness/Ui';
import { post } from './post';

const REFUSAL = 'Give a city as well';

/** Code that looks at the values before a save, and code that runs when a form opens. */
export const formScripts: Pick<AppSetup, 'inOldUi' | 'extensions'> = {
  inOldUi: ({ RegisterFeature }) => {
    RegisterFeature('needsCity', ({ city }: Record<string, unknown>) =>
      city ? { success: true } : { success: false, msg: REFUSAL },
    );
    RegisterFeature('greet', (_: unknown, { logicalName }: { logicalName: string }) =>
      post('greetings', { entityName: logicalName }),
    );
  },
  extensions: {
    checks: { needsCity: ({ city }) => (city ? null : REFUSAL) },
    scripts: { greet: ({ entityName }) => void post('greetings', { entityName }) },
  },
};

/** The form without its second tab for an order that is closed. */
const withoutMoney = (form: FormDefinition, values: Record<string, unknown>): FormDefinition => {
  if (values.status !== 2) return form;
  const { GENERAL } = form.layout.tabs;
  return { ...form, layout: { ...form.layout, tabs: { GENERAL } } };
};

/** A form that depends on its record. */
export const refinedForm: Pick<AppSetup, 'inOldUi' | 'extensions'> = {
  inOldUi: ({ RegisterFeature }) =>
    RegisterFeature('useEvaluateFormDefinition', (form: FormDefinition, values: object) => ({
      evaluatedForm: withoutMoney(form, values as Record<string, unknown>),
      isLoadingForm: false,
    })),
  extensions: { refineForm: (form, { values }) => withoutMoney(form, values) },
};

const isHidden = ({ visible }: { visible?: unknown }, paid: unknown) =>
  typeof visible === 'string' && paid !== true;

/** What an expression engine makes of a form whose only expression asks whether it is paid. */
const evaluate = (form: FormDefinition, paid: unknown): FormDefinition => ({
  ...form,
  columns: Object.fromEntries(
    Object.entries(form.columns).map(([key, column]) => [
      key,
      { ...column, visible: !isHidden(column, paid) },
    ]),
  ),
});

/** An app gives the old UI an expression engine. The new UI has one. */
export const visibleByPaid: Pick<AppSetup, 'inOldUi'> = {
  inOldUi: ({ RegisterFeature }) =>
    RegisterFeature(
      'useEvaluateFormDefinition',
      (form: FormDefinition, { paid }: Record<string, unknown>) => ({
        evaluatedForm: evaluate(form, paid),
        isLoadingForm: false,
      }),
    ),
};
