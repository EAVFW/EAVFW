import { useId } from 'react';
import { useLookup } from '@eavfw/core';
import type { FieldModel, RecordFormState } from '@eavfw/core';

interface FieldProps {
  field: FieldModel;
  form: RecordFormState;
}

/** The label, the control and what is wrong with the value. */
export function TaskField({ field, form }: FieldProps) {
  const id = useId();
  const errors = form.errors.fields[field.logicalName] ?? [];
  const Control = field.kind === 'lookup' ? LookupControl : PlainControl;
  return (
    <p>
      <label htmlFor={id}>{field.label}</label>
      <Control id={id} field={field} form={form} />
      {errors.map((error) => (
        <span key={error} role="alert">
          {error}
        </span>
      ))}
    </p>
  );
}

interface ControlProps extends FieldProps {
  id: string;
}

const INPUT_TYPES: Partial<Record<FieldModel['kind'], string>> = {
  integer: 'number',
  decimal: 'number',
  date: 'date',
  time: 'time',
};

/** One element for each kind this app uses. `field.kind` has them all. */
function PlainControl({ id, field, form }: ControlProps) {
  const value = form.values[field.logicalName];
  const change = (next: unknown) => form.setValue(field, next);
  const text = String(value ?? '');
  const shared = { id, disabled: field.readOnly };
  if (field.kind === 'boolean') {
    return (
      <input
        {...shared}
        type="checkbox"
        checked={value === true}
        onChange={(event) => change(event.target.checked)}
      />
    );
  }
  if (field.kind === 'multiline') {
    return (
      <textarea {...shared} value={text} onChange={(event) => change(event.target.value || null)} />
    );
  }
  if (field.kind === 'choice') {
    return (
      <select
        {...shared}
        value={text}
        onChange={(event) => change(event.target.value === '' ? null : Number(event.target.value))}
      >
        <option value="" />
        {field.options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    );
  }
  return (
    <input
      {...shared}
      type={INPUT_TYPES[field.kind] ?? 'text'}
      step="any"
      value={text}
      onChange={(event) => change(event.target.value || null)}
    />
  );
}

/** The first records by name. `setSearch` finds others. */
function LookupControl({ id, field, form }: ControlProps) {
  const selectedId = form.values[field.logicalName] as string | null | undefined;
  const { options, selectedLabel, setIsOpen } = useLookup({
    entityName: field.lookupEntity ?? '',
    selectedId,
  });
  const isListed = options.some((option) => option.id === selectedId);
  return (
    <select
      id={id}
      disabled={field.readOnly}
      value={selectedId ?? ''}
      onFocus={() => setIsOpen(true)}
      onChange={(event) => form.setValue(field, event.target.value || null)}
    >
      <option value="" />
      {selectedId && !isListed && <option value={selectedId}>{selectedLabel}</option>}
      {options.map((option) => (
        <option key={option.id} value={option.id}>
          {option.label}
        </option>
      ))}
    </select>
  );
}
