import { useState } from 'react';
import type { ReactNode } from 'react';
import type { AnyField } from '@eavfw/core/kit';

import { hiddenStyle } from './shared';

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
        onKeyDown={(event) => {
          if (event.key !== 'Escape' || !isOpen) return;
          event.stopPropagation();
          // Or the browser closes a dialog around it.
          event.preventDefault();
          setIsOpen(false);
        }}
      />
      {isOpen && <span role="note">{text}</span>}
    </>
  );
}
