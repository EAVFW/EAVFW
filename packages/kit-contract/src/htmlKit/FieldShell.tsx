import { useState } from 'react';
import type { ReactNode } from 'react';
import type { FieldProps } from '@eavfw/core/kit';

import { hiddenStyle } from './shared';

export type AnyField = Omit<FieldProps<unknown>, 'onChange'>;

/** What the control needs to belong to its label and its errors. */
export const controlProps = (field: AnyField) => ({
  id: field.id,
  'aria-required': field.required || undefined,
  'aria-invalid': field.errors.length > 0 || undefined,
  'aria-describedby': field.errors.length > 0 ? `${field.id}-errors` : undefined,
});

export function FieldShell({ field, children }: { field: AnyField; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={field.id} style={field.isLabelHidden ? hiddenStyle : undefined}>
        {field.label}
        {field.required && <span aria-hidden> *</span>}
      </label>
      {field.description && <Description {...field.description} />}
      {children}
      {field.errors.length > 0 && <p id={`${field.id}-errors`}>{field.errors.join(' ')}</p>}
    </div>
  );
}

function Description({ text, buttonLabel }: { text: string; buttonLabel: string }) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        aria-label={buttonLabel}
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
      />
      {isOpen && <span role="note">{text}</span>}
    </>
  );
}
