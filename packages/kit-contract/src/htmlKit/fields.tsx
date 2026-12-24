import {
  controlProps,
  fileInputProps,
  fromDateInput,
  isPlaceholderOnly,
  toDateInput,
} from '@eavfw/core/kit';
import type {
  ChoiceFieldProps,
  ChoicesFieldProps,
  DateFieldProps,
  FieldFrameProps,
  FieldProps,
  FileFieldProps,
  MultilineFieldProps,
  NumberFieldProps,
  StoredFile,
  TextFieldProps,
  TimeFieldProps,
} from '@eavfw/core/kit';

import { FieldShell } from './FieldShell';

export function TextField(props: TextFieldProps) {
  return (
    <FieldShell field={props}>
      <input
        {...controlProps(props)}
        inputMode={props.format}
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
        spellCheck={props.isCode ? false : undefined}
        style={props.isCode ? { fontFamily: 'monospace' } : undefined}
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
      {props.suffix && <span>{props.suffix}</span>}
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

export function ChoicesField(props: ChoicesFieldProps) {
  return (
    <FieldShell field={props}>
      <select
        {...controlProps(props)}
        multiple
        value={(props.value ?? []).map(String)}
        disabled={props.readOnly}
        onChange={(event) => {
          const chosen = [...event.target.selectedOptions].map((option) => Number(option.value));
          props.onChange(chosen.length > 0 ? chosen : null);
        }}
      >
        {props.options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </FieldShell>
  );
}

export function TimeField({ withSeconds, ...props }: TimeFieldProps) {
  if (isPlaceholderOnly(props)) return <TextField {...props} />;
  return (
    <FieldShell field={props}>
      <input
        {...controlProps(props)}
        type="time"
        step={withSeconds ? 1 : undefined}
        value={props.value ?? ''}
        readOnly={props.readOnly}
        onChange={(event) => props.onChange(event.target.value || null)}
      />
    </FieldShell>
  );
}

export function FileField(props: FileFieldProps) {
  const { value, readOnly, placeholder, onChange, texts } = props;
  return (
    <FieldShell field={props}>
      <input {...fileInputProps(props)} />
      {!readOnly && <label htmlFor={props.id}>{texts.choose}</label>}
      {value ? <StoredFileName {...value} /> : <span>{placeholder}</span>}
      {value && !readOnly && (
        <button type="button" onClick={() => onChange(null)}>
          {texts.remove}
        </button>
      )}
    </FieldShell>
  );
}

const StoredFileName = ({ name, href }: StoredFile) =>
  href ? <a href={href}>{name}</a> : <span>{name}</span>;

export function FieldFrame({ children, ...field }: FieldFrameProps) {
  return <FieldShell field={field}>{children}</FieldShell>;
}
