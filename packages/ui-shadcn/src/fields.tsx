import { useRef } from 'react';
import type { ReactNode } from 'react';
import * as Popover from '@radix-ui/react-popover';
import * as SwitchPrimitive from '@radix-ui/react-switch';
import { Command } from 'cmdk';
import { Check, ChevronsUpDown, X } from 'lucide-react';
import type {
  ChoiceFieldProps,
  DateFieldProps,
  FieldProps,
  LookupFieldProps,
  NumberFieldProps,
} from '@eavfw/core';
import { fromDateInput, toDateInput, useNumberText } from '@eavfw/core';

import { cn, control, focusRing } from './cn';
import { useKitContainer } from './KitRoot';
import { UiButton } from './ui/button';

type AnyField = Omit<FieldProps<unknown>, 'onChange'>;

const describe = (field: AnyField) => ({
  'aria-invalid': field.errors.length > 0 || undefined,
  'aria-required': field.required || undefined,
  'aria-describedby':
    [field.errors.length > 0 && `${field.id}-error`, field.description && `${field.id}-hint`]
      .filter(Boolean)
      .join(' ') || undefined,
});

function Label({ field }: { field: AnyField }) {
  return (
    <label id={`${field.id}-label`} htmlFor={field.id} className="block text-sm font-medium">
      {field.label}
      {field.required && (
        <span aria-hidden className="ml-0.5 text-destructive">
          *
        </span>
      )}
    </label>
  );
}

function Notes({ field }: { field: AnyField }) {
  return (
    <>
      {field.description && (
        <p id={`${field.id}-hint`} className="text-xs text-muted-foreground">
          {field.description}
        </p>
      )}
      {field.errors.length > 0 && (
        <p id={`${field.id}-error`} className="text-xs font-medium text-destructive">
          {field.errors.join(' ')}
        </p>
      )}
    </>
  );
}

function Wrapper({ field, children }: { field: AnyField; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label field={field} />
      {children}
      <Notes field={field} />
    </div>
  );
}

export function TextField(props: FieldProps<string>) {
  return (
    <Wrapper field={props}>
      <input
        id={props.id}
        className={cn(control, 'h-9')}
        value={props.value ?? ''}
        readOnly={props.readOnly}
        onChange={(event) => props.onChange(event.target.value || null)}
        {...describe(props)}
      />
    </Wrapper>
  );
}

export function MultilineField(props: FieldProps<string>) {
  return (
    <Wrapper field={props}>
      <textarea
        id={props.id}
        rows={4}
        className={cn(control, 'resize-y py-2')}
        value={props.value ?? ''}
        readOnly={props.readOnly}
        onChange={(event) => props.onChange(event.target.value || null)}
        {...describe(props)}
      />
    </Wrapper>
  );
}

export function NumberField(props: NumberFieldProps) {
  const [text, setText] = useNumberText(props);
  return (
    <Wrapper field={props}>
      <input
        id={props.id}
        type="number"
        step={props.integer ? 1 : 'any'}
        className={cn(control, 'h-9 max-w-48 tabular-nums')}
        value={text}
        readOnly={props.readOnly}
        onChange={(event) => setText(event.target.value)}
        {...describe(props)}
      />
    </Wrapper>
  );
}

export function BooleanField(props: FieldProps<boolean>) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-3">
        <SwitchPrimitive.Root
          id={props.id}
          checked={props.value === true}
          disabled={props.readOnly}
          onCheckedChange={props.onChange}
          className={cn(
            'h-5 w-9 shrink-0 cursor-pointer rounded-full bg-input transition-colors disabled:opacity-50 data-[state=checked]:bg-primary',
            focusRing,
          )}
          {...describe(props)}
        >
          <SwitchPrimitive.Thumb className="block h-4 w-4 translate-x-0.5 rounded-full bg-background transition-transform data-[state=checked]:translate-x-[18px]" />
        </SwitchPrimitive.Root>
        <Label field={props} />
      </div>
      <Notes field={props} />
    </div>
  );
}

export function ChoiceField(props: ChoiceFieldProps) {
  return (
    <Wrapper field={props}>
      <select
        id={props.id}
        className={cn(control, 'h-9')}
        value={props.value ?? ''}
        disabled={props.readOnly}
        onChange={(event) =>
          props.onChange(event.target.value === '' ? null : Number(event.target.value))
        }
        {...describe(props)}
      >
        <option value="">{props.placeholder}</option>
        {props.options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </Wrapper>
  );
}

export function DateField(props: DateFieldProps) {
  return (
    <Wrapper field={props}>
      <input
        id={props.id}
        type={props.withTime ? 'datetime-local' : 'date'}
        className={cn(control, 'h-9 max-w-60 tabular-nums')}
        value={toDateInput(props.value, props.withTime)}
        readOnly={props.readOnly}
        onChange={(event) => props.onChange(fromDateInput(event.target.value, props.withTime))}
        {...describe(props)}
      />
    </Wrapper>
  );
}

export function LookupField(props: LookupFieldProps) {
  const { texts } = props;
  const container = useKitContainer();
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <Wrapper field={props}>
      <Popover.Root open={props.isOpen} onOpenChange={props.onOpenChange}>
        <div className="flex gap-1">
          <Popover.Trigger asChild>
            <button
              ref={trigger}
              id={props.id}
              type="button"
              role="combobox"
              aria-expanded={props.isOpen}
              aria-labelledby={`${props.id}-label ${props.id}`}
              disabled={props.readOnly}
              className={cn(
                control,
                'flex h-9 cursor-pointer items-center justify-between gap-2 text-left',
                !props.value && 'text-muted-foreground',
              )}
              {...describe(props)}
            >
              <span className="truncate">
                {props.value ? props.selectedLabel || texts.loading : texts.choose}
              </span>
              <ChevronsUpDown aria-hidden className="h-4 w-4 shrink-0 opacity-60" />
            </button>
          </Popover.Trigger>
          {props.value && !props.readOnly && !props.required && (
            <UiButton
              variant="ghost"
              className="h-9 w-9 px-0"
              aria-label={`${texts.clear} ${props.label}`}
              onClick={() => {
                props.onSelect(null);
                trigger.current?.focus();
              }}
            >
              <X aria-hidden className="h-4 w-4" />
            </UiButton>
          )}
        </div>
        <Popover.Portal container={container}>
          <Popover.Content
            align="start"
            sideOffset={4}
            className="z-50 w-[var(--radix-popover-trigger-width)] overflow-hidden rounded-md border border-solid border-border bg-card shadow-lg"
          >
            <Command shouldFilter={false} label={texts.search}>
              <Command.Input
                value={props.search}
                onValueChange={props.onSearch}
                placeholder={texts.search}
                className="h-10 w-full border-b border-solid border-border px-3 text-sm outline-none placeholder:text-muted-foreground"
              />
              <Command.List className="max-h-64 overflow-y-auto p-1">
                {props.options.length === 0 && (
                  <div className="px-3 py-6 text-center text-sm text-muted-foreground">
                    {props.isLoading ? texts.loading : texts.empty}
                  </div>
                )}
                {props.options.map((option) => (
                  <Command.Item
                    key={option.id}
                    value={option.id}
                    onSelect={() => props.onSelect(option)}
                    className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground"
                  >
                    <Check
                      aria-hidden
                      className={cn('h-4 w-4 shrink-0', option.id !== props.value && 'opacity-0')}
                    />
                    <span className="truncate">{option.label}</span>
                  </Command.Item>
                ))}
              </Command.List>
            </Command>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </Wrapper>
  );
}
