import type { FieldProps } from './kit';

/** A field of any type, for what does not depend on its value. */
export type AnyField = Omit<FieldProps<unknown>, 'onChange'>;

/** What a control needs to belong to its label and its errors, which have the id `${id}-errors`. */
export const controlProps = (field: AnyField) => ({
  id: field.id,
  'aria-required': field.required || undefined,
  'aria-invalid': field.errors.length > 0 || undefined,
  'aria-describedby': field.errors.length > 0 ? `${field.id}-errors` : undefined,
});
