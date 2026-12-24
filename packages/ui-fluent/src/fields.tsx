import type { HTMLAttributes } from 'react';
import {
  Checkbox,
  Dropdown,
  Input,
  makeStyles,
  mergeClasses,
  Option,
  Textarea,
  tokens,
} from '@fluentui/react-components';
import { controlProps } from '@eavfw/core/kit';
import type {
  ChoiceFieldProps,
  FieldProps,
  MultilineFieldProps,
  NumberFieldProps,
  TextFieldProps,
} from '@eavfw/core/kit';

import { FieldShell, labelledBy, RequiredMark, useReadOnlyClass } from './FieldShell';
import { metrics, multilineMetrics } from './metrics';
import { useSharedStyles } from './shared';

const useStyles = makeStyles({
  input: { width: '100%', minWidth: 0 },
  checkbox: { alignItems: 'center', minHeight: metrics.boxRowHeight, overflowWrap: 'anywhere' },
  code: { fontFamily: tokens.fontFamilyMonospace },
  box: { margin: 0 },
  boxInput: { width: metrics.boxSize },
  boxLabel: { padding: '0 0 0 4px' },
  boxLabelOn: { color: tokens.colorNeutralForeground1 },
});

export function TextField(props: TextFieldProps) {
  return <TextInput field={props} inputMode={props.format} />;
}

export function NumberField(props: NumberFieldProps) {
  return (
    <TextInput
      field={props}
      inputMode={props.integer ? 'numeric' : 'decimal'}
      suffix={props.suffix}
    />
  );
}

interface TextInputProps {
  field: FieldProps<string>;
  inputMode?: HTMLAttributes<HTMLInputElement>['inputMode'];
  suffix?: string;
}

function TextInput({ field, inputMode, suffix }: TextInputProps) {
  const styles = useStyles();
  const readOnly = useReadOnlyClass(field);
  return (
    <FieldShell field={field}>
      <Input
        {...controlProps(field)}
        className={mergeClasses(styles.input, readOnly)}
        inputMode={inputMode}
        contentAfter={suffix}
        value={field.value ?? ''}
        placeholder={field.placeholder ?? undefined}
        readOnly={field.readOnly}
        onChange={(_, data) => field.onChange(data.value || null)}
      />
    </FieldShell>
  );
}

export function MultilineField(props: MultilineFieldProps) {
  const styles = useStyles();
  const readOnly = useReadOnlyClass(props);
  const height = props.rows * multilineMetrics.line + multilineMetrics.padding;
  return (
    <FieldShell field={props}>
      <Textarea
        {...controlProps(props)}
        className={mergeClasses(styles.input, readOnly)}
        style={{ height }}
        spellCheck={props.isCode ? false : undefined}
        textarea={{
          className: props.isCode ? styles.code : undefined,
          style: { height: '100%', maxHeight: 'none' },
        }}
        rows={props.rows}
        resize="none"
        value={props.value ?? ''}
        placeholder={props.placeholder ?? undefined}
        readOnly={props.readOnly}
        onChange={(_, data) => props.onChange(data.value || null)}
      />
    </FieldShell>
  );
}

export function BooleanField(props: FieldProps<boolean>) {
  const styles = useStyles();
  const label = (
    <>
      {props.label}
      {props.required && <RequiredMark />}
    </>
  );
  return (
    <FieldShell field={props} hasOwnLabel>
      <Checkbox
        {...controlProps(props)}
        size="large"
        className={styles.checkbox}
        input={{ className: styles.boxInput }}
        indicator={{ className: styles.box }}
        label={
          props.isLabelHidden
            ? undefined
            : {
                className: mergeClasses(styles.boxLabel, !props.readOnly && styles.boxLabelOn),
                children: label,
              }
        }
        aria-label={props.isLabelHidden ? props.label : undefined}
        checked={props.value ?? false}
        disabled={props.readOnly}
        onChange={(_, data) => props.onChange(data.checked === true)}
      />
    </FieldShell>
  );
}

const NONE = '';

export function ChoiceField(props: ChoiceFieldProps) {
  const { value, options, placeholder, required, readOnly, onChange } = props;
  const styles = useStyles();
  const shared = useSharedStyles();
  const selected = options.find((option) => option.value === value);
  return (
    <FieldShell field={props}>
      <Dropdown
        clearButton={null}
        {...labelledBy(props)}
        className={styles.input}
        button={{
          children: <span className={shared.cutText}>{selected?.label ?? placeholder}</span>,
        }}
        placeholder={placeholder ?? undefined}
        disabled={readOnly}
        value={selected?.label ?? ''}
        selectedOptions={selected ? [String(selected.value)] : []}
        onOptionSelect={(_, { optionValue }) =>
          onChange(optionValue === NONE || optionValue === undefined ? null : Number(optionValue))
        }
      >
        {!required && selected && placeholder !== null && (
          <Option value={NONE} text={placeholder}>
            {placeholder}
          </Option>
        )}
        {options.map((option) => (
          <Option key={option.value} value={String(option.value)}>
            {option.label}
          </Option>
        ))}
      </Dropdown>
    </FieldShell>
  );
}
