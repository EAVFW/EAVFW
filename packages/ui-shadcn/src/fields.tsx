import * as SwitchPrimitive from '@radix-ui/react-switch';
import { controlProps } from '@eavfw/core/kit';
import type {
  ChoiceFieldProps,
  FieldProps,
  MultilineFieldProps,
  NumberFieldProps,
  TextFieldProps,
} from '@eavfw/core/kit';

import { cn, control, focusRing } from './cn';
import { FieldShell } from './FieldShell';
import { Select } from './ui/select';

export function TextField(props: TextFieldProps) {
  return (
    <FieldShell field={props}>
      <input
        {...controlProps(props)}
        inputMode={props.format}
        className={control}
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
        className={cn(control, 'h-auto resize-y py-2', props.isCode && 'font-mono')}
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
      <div className="flex items-center gap-2">
        <input
          {...controlProps(props)}
          inputMode={props.integer ? 'numeric' : 'decimal'}
          className={cn(control, 'tabular-nums')}
          value={props.value ?? ''}
          placeholder={props.placeholder ?? undefined}
          readOnly={props.readOnly}
          onChange={(event) => props.onChange(event.target.value || null)}
        />
        {props.suffix && <span className="text-sm text-muted-foreground">{props.suffix}</span>}
      </div>
    </FieldShell>
  );
}

export function BooleanField(props: FieldProps<boolean>) {
  return (
    <FieldShell field={props} isInline>
      <SwitchPrimitive.Root
        {...controlProps(props)}
        checked={props.value === true}
        disabled={props.readOnly}
        onCheckedChange={props.onChange}
        className={cn(
          'h-6 w-10 shrink-0 cursor-pointer rounded-full bg-input p-0.5 transition-colors disabled:cursor-default disabled:opacity-60 data-[state=checked]:bg-primary',
          focusRing,
        )}
      >
        <SwitchPrimitive.Thumb className="block h-5 w-5 rounded-full bg-card transition-transform data-[state=checked]:translate-x-4" />
      </SwitchPrimitive.Root>
    </FieldShell>
  );
}

export function ChoiceField(props: ChoiceFieldProps) {
  return (
    <FieldShell field={props}>
      <Select
        {...controlProps(props)}
        className={cn(props.value === null && 'text-muted-foreground')}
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
      </Select>
    </FieldShell>
  );
}
