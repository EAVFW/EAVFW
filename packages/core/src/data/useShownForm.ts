import { useCallback, useMemo } from 'react';
import type { EntityDefinition, FormDefinition } from '@eavfw/manifest';

import { useEav } from '../EavProvider';
import { useExpressionScope } from '../hooks/useExpressionScope';
import { buildFormModel, getFormName } from '../model/formModel';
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
  const { model, user, preset, extensions } = useEav();
  const { defaultForm } = preset;
  const { refineForm } = extensions;
  const name = getFormName(entity, formName);
  const refine = useCallback(
    (forValues: Values) => {
      const definition = entity.forms?.[name];
      if (!refineForm || !definition) return definition;
      const context = { entityName: entity.logicalName, formName: name, values: forValues };
      return refineForm(definition, context);
    },
    [refineForm, entity, name],
  );
  const build = useCallback(
    (definition: FormDefinition | undefined) =>
      given ?? buildFormModel(model, entity, { formName: name, definition, user, defaultForm }),
    [given, model, entity, name, user, defaultForm],
  );
  const refined = useMemo(() => refine(values), [refine, values]);
  const fullForm = useMemo(() => build(refined), [build, refined]);
  const scope = useExpressionScope(values);
  const form = useMemo(() => applyRules(fullForm, scope), [fullForm, scope]);
  return {
    form,
    /** What the rules hide included. */
    fullForm,
    getFormFor: (others: Values): FormModel => {
      const refinedForOthers = refine(others);
      const full = refinedForOthers === refined ? fullForm : build(refinedForOthers);
      return applyRules(full, { ...scope, values: others });
    },
  };
}
