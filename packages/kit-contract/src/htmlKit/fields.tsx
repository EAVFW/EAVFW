import { controlProps, fromDateInput, isPlaceholderOnly, toDateInput } from '@eavfw/core/kit';
import type {
  ChoiceFieldProps,
  DateFieldProps,
  FieldProps,
  MultilineFieldProps,
  NumberFieldProps,
} from '@eavfw/core/kit';

import { FieldShell } from './FieldShell';

export function TextField(props: FieldProps<string>) {
  return (
    <FieldShell field={props}>
      <input
        {...controlProps(props)}
        value={props.value ?? ''}
        placeholder={props.placeholder ?? undefined}
        readOnly={props.readOnly}
        onChange={(event) => props.onChange(event.target.value || null)}
      />
    </FieldShell>
  );
}

export function MultilineField(props: MultilineFieldProps) {
  return (
    <FieldShell field={props}>
      <textarea
        {...controlProps(props)}
        rows={props.rows}
        value={props.value ?? ''}
        placeholder={props.placeholder ?? undefined}
        readOnly={props.readOnly}
        onChange={(event) => props.onChange(event.target.value || null)}
      />
    </FieldShell>
  );
}

export function NumberField(props: NumberFieldProps) {
  return (
    <FieldShell field={props}>
      <input
        {...controlProps(props)}
        inputMode={props.integer ? 'numeric' : 'decimal'}
        value={props.value ?? ''}
        placeholder={props.placeholder ?? undefined}
        readOnly={props.readOnly}
        onChange={(event) => props.onChange(event.target.value || null)}
      />
    </FieldShell>
  );
}

export function BooleanField(props: FieldProps<boolean>) {
  return (
    <FieldShell field={props}>
      <input
        {...controlProps(props)}
        type="checkbox"
        checked={props.value ?? false}
        disabled={props.readOnly}
        onChange={(event) => props.onChange(event.target.checked)}
      />
    </FieldShell>
  );
}

export function ChoiceField(props: ChoiceFieldProps) {
  return (
    <FieldShell field={props}>
      <select
        {...controlProps(props)}
        value={props.value ?? ''}
        disabled={props.readOnly}
        onChange={(event) =>
          props.onChange(event.target.value === '' ? null : Number(event.target.value))
        }
      >
        {(props.value === null || props.placeholder !== null) && (
          <option value="">{props.placeholder}</option>
        )}
        {props.options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </FieldShell>
  );
}

/** The browser's own calendar speaks the user's language, so `texts` is not needed. */
export function DateField(props: DateFieldProps) {
  if (isPlaceholderOnly(props)) return <TextField {...props} />;
  return (
    <FieldShell field={props}>
      <input
        {...controlProps(props)}
        type={props.withTime ? 'datetime-local' : 'date'}
        value={toDateInput(props.value, props.withTime)}
        readOnly={props.readOnly}
        onChange={(event) => props.onChange(fromDateInput(event.target.value, props.withTime))}
      />
    </FieldShell>
  );
}
