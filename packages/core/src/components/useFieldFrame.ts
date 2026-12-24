import { useId } from 'react';

import type { RecordFormState } from '../data/useRecordForm';
import { useEav } from '../EavProvider';
import { useDescription } from '../hooks/useDescription';
import { useExpressionScope } from '../hooks/useExpressionScope';
import type { FieldProps } from '../kit';
import { readStyles } from '../model/styles';
import type { FieldModel } from '../model/types';
import { findWarnings } from '../rules/findWarnings';

export type FieldFrame = Omit<FieldProps<unknown>, 'value' | 'onChange'>;

/** What is around the control of a field: its name, help, warnings, errors and size. */
export function useFieldFrame(field: FieldModel, state: RecordFormState): FieldFrame {
  const { model, texts } = useEav();
  const id = useId();
  const scope = useExpressionScope(state.values);
  const description = useDescription(state.entity, field);
  const { logicalName: name, label, isLabelHidden, required, readOnly, attribute } = field;
  return {
    // The same field can be in several places, so its name is not enough.
    id: `${id}-${name}`,
    label,
    isLabelHidden,
    description: description ? { text: description, buttonLabel: texts.about(label) } : null,
    placeholder: attribute.readonly ? texts.calculatedOnSave : null,
    required,
    readOnly,
    errors: state.errors.fields[name] ?? [],
    warnings: findWarnings(field, model, scope),
    ...readStyles(field.settings),
    onFocusChange: (hasFocus) => state.setFocus(field, hasFocus),
  };
}
