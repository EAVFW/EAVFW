import type { ReactElement } from 'react';
import {
  Button,
  Combobox,
  Dropdown,
  Field,
  Input,
  Option,
  Spinner,
  Switch,
  Textarea,
} from '@fluentui/react-components';
import type {
  ChoiceFieldProps,
  DateFieldProps,
  FieldProps,
  LookupFieldProps,
  NumberFieldProps,
} from '@eavfw/core';
import { fromDateInput, toDateInput, useNumberText } from '@eavfw/core';

function Wrapper({
  field,
  children,
}: {
  field: Omit<FieldProps<unknown>, 'onChange'>;
  children: ReactElement;
}) {
  return (
    <Field
      label={{ children: field.label, htmlFor: field.id }}
      hint={field.description}
      required={field.required}
      validationState={field.errors.length ? 'error' : 'none'}
      validationMessage={field.errors.join(' ') || undefined}
    >
      {children}
    </Field>
  );
}

export function TextField(props: FieldProps<string>) {
  return (
    <Wrapper field={props}>
      <Input
        id={props.id}
        value={props.value ?? ''}
        readOnly={props.readOnly}
        onChange={(_, data) => props.onChange(data.value || null)}
      />
    </Wrapper>
  );
}

export function MultilineField(props: FieldProps<string>) {
  return (
    <Wrapper field={props}>
      <Textarea
        id={props.id}
        rows={4}
        resize="vertical"
        value={props.value ?? ''}
        readOnly={props.readOnly}
        onChange={(_, data) => props.onChange(data.value || null)}
      />
    </Wrapper>
  );
}

export function NumberField(props: NumberFieldProps) {
  const [text, setText] = useNumberText(props);
  return (
    <Wrapper field={props}>
      <Input
        id={props.id}
        type="number"
        step={props.integer ? 1 : 'any'}
        value={text}
        readOnly={props.readOnly}
        onChange={(_, data) => setText(data.value)}
      />
    </Wrapper>
  );
}

export function BooleanField(props: FieldProps<boolean>) {
  return (
    <Wrapper field={props}>
      <Switch
        id={props.id}
        checked={props.value === true}
        disabled={props.readOnly}
        onChange={(_, data) => props.onChange(data.checked)}
      />
    </Wrapper>
  );
}

export function ChoiceField(props: ChoiceFieldProps) {
  const selected = props.options.find((o) => o.value === props.value);
  return (
    <Wrapper field={props}>
      <Dropdown
        id={props.id}
        placeholder={props.placeholder}
        disabled={props.readOnly}
        value={selected?.label ?? ''}
        selectedOptions={selected ? [String(selected.value)] : []}
        onOptionSelect={(_, data) =>
          props.onChange(data.optionValue ? Number(data.optionValue) : null)
        }
      >
        {!props.required && <Option value="">{props.placeholder}</Option>}
        {props.options.map((option) => (
          <Option key={option.value} value={String(option.value)}>
            {option.label}
          </Option>
        ))}
      </Dropdown>
    </Wrapper>
  );
}

export function DateField(props: DateFieldProps) {
  return (
    <Wrapper field={props}>
      <Input
        id={props.id}
        type={props.withTime ? 'datetime-local' : 'date'}
        value={toDateInput(props.value, props.withTime)}
        readOnly={props.readOnly}
        onChange={(_, data) => props.onChange(fromDateInput(data.value, props.withTime))}
      />
    </Wrapper>
  );
}

export function LookupField(props: LookupFieldProps) {
  const { texts } = props;
  return (
    <Wrapper field={props}>
      <Combobox
        id={props.id}
        freeform
        placeholder={texts.choose}
        disabled={props.readOnly}
        open={props.isOpen}
        onOpenChange={(_, data) => props.onOpenChange(data.open)}
        value={props.isOpen ? props.search : props.selectedLabel}
        selectedOptions={props.value ? [props.value] : []}
        onChange={(event) => props.onSearch(event.target.value)}
        onOptionSelect={(_, data) =>
          props.onSelect(props.options.find((o) => o.id === data.optionValue) ?? null)
        }
        clearable={!props.required}
      >
        {props.isLoading && <Spinner size="tiny" label={texts.loading} />}
        {!props.isLoading && props.options.length === 0 && (
          <Button appearance="transparent" disabled>
            {texts.empty}
          </Button>
        )}
        {props.options.map((option) => (
          <Option key={option.id} value={option.id}>
            {option.label}
          </Option>
        ))}
      </Combobox>
    </Wrapper>
  );
}
