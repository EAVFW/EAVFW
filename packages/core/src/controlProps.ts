import type { ChangeEvent, FocusEvent } from 'react';

import type { FieldProps, FileFieldProps } from './kit';

/** A field of any type, for what does not depend on its value. */
export type AnyField = Omit<FieldProps<unknown>, 'value' | 'onChange'>;

/**
 * What a control needs to belong to its label, its errors and its warnings. The last two have the
 * ids `${id}-errors` and `${id}-warnings`.
 */
export function controlProps(field: AnyField) {
  const notes = [
    field.errors.length > 0 && `${field.id}-errors`,
    field.warnings?.length && `${field.id}-warnings`,
  ].filter(Boolean);
  return {
    id: field.id,
    'aria-required': field.required || undefined,
    'aria-invalid': field.errors.length > 0 || undefined,
    'aria-describedby': notes.join(' ') || undefined,
  };
}

/** For the outermost element of a field. What the field opens elsewhere on the page counts too. */
export const focusProps = ({ onFocusChange }: AnyField) => ({
  onFocus: () => onFocusChange?.(true),
  onBlur: ({ target }: FocusEvent<HTMLElement>) => {
    // Still the active element: it is the whole window that was left.
    if (document.activeElement !== target) onFocusChange?.(false);
  },
});

/** For the `<input>` of a file field. Picking the same file twice in a row is reported twice. */
export function fileInputProps({ accept, onPick, ...field }: FileFieldProps) {
  const { 'aria-required': required, ...props } = controlProps(field);
  return {
    ...props,
    type: 'file',
    accept: accept ?? undefined,
    required,
    disabled: field.readOnly,
    onChange: ({ currentTarget }: ChangeEvent<HTMLInputElement>) => {
      const file = currentTarget.files?.[0];
      if (file) onPick(file);
      currentTarget.value = '';
    },
  };
}
