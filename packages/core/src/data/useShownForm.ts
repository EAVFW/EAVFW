import { useMemo } from 'react';
import type { EntityDefinition } from '@eavfw/manifest';

import { useEav } from '../EavProvider';
import { useExpressionScope } from '../hooks/useExpressionScope';
import { buildFormModel } from '../model/formModel';
import type { FormModel } from '../model/types';
import { applyRules } from '../rules/applyRules';
import type { Values } from './values';

export interface ShownFormOptions {
  entity: EntityDefinition;
  formName?: string;
  /** Used as it is, in place of one of the entity's. */
  form?: FormModel;
}

/** A form as it is for these values, and as it would be for others. */
export function useShownForm({ entity, formName, form: given }: ShownFormOptions, values: Values) {
  const { model, user, preset } = useEav();
  const { defaultForm } = preset;
  const fullForm = useMemo(
    () => given ?? buildFormModel(model, entity, { formName, user, defaultForm }),
    [given, model, entity, formName, user, defaultForm],
  );
  const scope = useExpressionScope(values);
  const form = useMemo(() => applyRules(fullForm, scope), [fullForm, scope]);
  return {
    form,
    getFormFor: (others: Values): FormModel => applyRules(fullForm, { ...scope, values: others }),
  };
}
