import { useId } from 'react';
import { toNumberText, useEav } from '@eavfw/core';
import type { FieldModel, RecordFormState } from '@eavfw/core';
import { controlProps, focusProps, fromDateInput, toDateInput } from '@eavfw/core/kit';
import type { AnyField } from '@eavfw/core/kit';

import { LookupField } from './LookupField';

interface TaskFieldProps {
  field: FieldModel;
  form: RecordFormState;
}

/** The label, the control and what is wrong with the value. */
export function TaskField({ field, form }: TaskFieldProps) {
  const id = useId();
  const errors = form.errors.fields[field.logicalName] ?? [];
  const shared: AnyField = {
    id,
    errors,
    label: field.label,
    isLabelHidden: field.isLabelHidden,
    description: null,
    placeholder: null,
    required: field.required,
    readOnly: field.readOnly,
    onFocusChange: (hasFocus) => form.setFocus(field, hasFocus),
  };
  const Control = field.kind === 'lookup' ? LookupField : PlainControl;
  return (
    <div {...focusProps(shared)}>
      <label htmlFor={id}>
        {field.label}
        {field.required && <span aria-hidden> *</span>}
      </label>
      <Control shared={shared} field={field} form={form} />
      <span id={`${id}-errors`}>{errors.join(' ')}</span>
    </div>
  );
}

export interface ControlProps extends TaskFieldProps {
  shared: AnyField;
}

/** One element for each kind this app uses. `field.kind` has them all. */
function PlainControl({ shared, field, form }: ControlProps) {
  const { model } = useEav();
  const value = form.values[field.logicalName];
  const text = String(value ?? '');
  const change = (next: unknown) => form.setValue(field, next);
  const props = { ...controlProps(shared), disabled: field.readOnly };
  switch (field.kind) {
    case 'boolean':
      return (
        <input
          {...props}
          type="checkbox"
          checked={value === true}
          onChange={(event) => change(event.target.checked)}
        />
      );
    case 'multiline':
      return (
        <textarea
          {...props}
          value={text}
          onChange={(event) => change(event.target.value || null)}
        />
      );
    case 'date':
    case 'datetime': {
      const withTime = field.kind === 'datetime';
      return (
        <input
          {...props}
          type={withTime ? 'datetime-local' : 'date'}
          value={toDateInput(text, withTime)}
          onChange={(event) => change(fromDateInput(event.target.value, withTime))}
        />
      );
    }
    case 'choice':
      return (
        <select
          {...props}
          value={text}
          onChange={(event) =>
            change(event.target.value === '' ? null : Number(event.target.value))
          }
        >
          <option value="" />
          {field.options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      );
    case 'time':
      return (
        <input
          {...props}
          type="time"
          value={text}
          onChange={(event) => change(event.target.value || null)}
        />
      );
    case 'integer':
    case 'decimal': {
      const number = typeof value === 'number' ? toNumberText(value, model.locale) : text;
      return (
        <input
          {...props}
          inputMode={field.kind === 'integer' ? 'numeric' : 'decimal'}
          value={form.typed[field.logicalName] ?? number}
          onChange={(event) => change(event.target.value || null)}
        />
      );
    }
    default:
      return (
        <input {...props} value={text} onChange={(event) => change(event.target.value || null)} />
      );
  }
}
