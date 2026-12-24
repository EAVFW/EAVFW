import { useState } from 'react';
import type { ReactNode } from 'react';
import { followLink } from '@eavfw/core/kit';
import type { AnyField, FieldLink } from '@eavfw/core/kit';

import { hiddenStyle } from './shared';

export function FieldShell({ field, children }: { field: AnyField; children: ReactNode }) {
  return (
    <div style={field.css}>
      <label
        id={`${field.id}-label`}
        htmlFor={field.id}
        style={field.isLabelHidden ? hiddenStyle : undefined}
      >
        {field.label}
        {field.required && <span aria-hidden> *</span>}
      </label>
      {field.description && <Description {...field.description} />}
      {field.link && <Link {...field.link} />}
      {children}
      {field.errors.length > 0 && <p id={`${field.id}-errors`}>{field.errors.join(' ')}</p>}
      {!!field.warnings?.length && <p id={`${field.id}-warnings`}>{field.warnings.join(' ')}</p>}
    </div>
  );
}

function Link({ href, label, onNavigate }: FieldLink) {
  return (
    <a href={href} onClick={onNavigate && followLink(() => onNavigate(href))}>
      {label}
    </a>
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
