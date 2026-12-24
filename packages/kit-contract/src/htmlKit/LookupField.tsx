import { useRef, useState } from 'react';
import type { FocusEvent, KeyboardEvent } from 'react';
import { controlProps } from '@eavfw/core/kit';
import type { LookupFieldProps } from '@eavfw/core/kit';

import { FieldShell } from './FieldShell';

/** Shows the chosen name until something is typed. */
export function LookupField(props: LookupFieldProps) {
  const { options, isOpen, onOpenChange, onLeave, onSelect, onCreate, readOnly, texts } = props;
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const listId = `${props.id}-list`;
  const activeOption = options[Math.min(active, options.length - 1)];

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && isOpen) {
      event.stopPropagation();
      // Or the browser closes a dialog around it.
      event.preventDefault();
      onOpenChange(false);
    }
    if (event.key === 'ArrowDown') {
      if (isOpen) setActive(Math.min(active + 1, options.length - 1));
      else onOpenChange(true);
    }
    if (event.key === 'ArrowUp') setActive(Math.max(active - 1, 0));
    if (event.key === 'Enter' && isOpen && activeOption) onSelect(activeOption);
  };
  /** The button goes away with the list, so focus has to be somewhere it can come back to. */
  const create = () => {
    input.current?.focus();
    onCreate?.();
  };
  return (
    <FieldShell field={props}>
      <div onBlur={(event) => leaves(event) && isOpen && onLeave()}>
        <input
          {...controlProps(props)}
          ref={input}
          role="combobox"
          aria-expanded={isOpen}
          aria-controls={isOpen ? listId : undefined}
          aria-activedescendant={
            isOpen && activeOption ? `${listId}-${activeOption.id}` : undefined
          }
          autoComplete="off"
          placeholder={isOpen ? texts.search : (props.placeholder ?? texts.choose)}
          readOnly={readOnly}
          value={props.search ?? props.selectedLabel}
          onClick={() => !readOnly && !isOpen && onOpenChange(true)}
          onKeyDown={readOnly ? undefined : onKeyDown}
          onChange={(event) => {
            setActive(0);
            if (!isOpen) onOpenChange(true);
            props.onSearch(event.target.value);
          }}
        />
        {props.value !== null && !readOnly && (
          <button
            type="button"
            onClick={() => {
              onSelect(null);
              input.current?.focus();
            }}
          >
            {texts.clear}
          </button>
        )}
        {isOpen && (
          <LookupList
            {...props}
            onCreate={onCreate && create}
            listId={listId}
            activeId={activeOption?.id ?? null}
          />
        )}
      </div>
    </FieldShell>
  );
}

function LookupList(props: LookupFieldProps & { listId: string; activeId: string | null }) {
  const { listId, activeId, options, value, isLoading, onSelect, onCreate, texts } = props;
  return (
    <div>
      <ul id={listId} role="listbox" aria-label={props.label}>
        {options.map((option) => (
          <li
            key={option.id}
            id={`${listId}-${option.id}`}
            role="option"
            aria-selected={option.id === value}
            data-active={option.id === activeId}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onSelect(option)}
          >
            {option.label}
          </li>
        ))}
      </ul>
      {isLoading && <p role="status">{texts.loading}</p>}
      {!isLoading && options.length === 0 && <p>{texts.empty}</p>}
      {onCreate && (
        <button type="button" onClick={onCreate}>
          {texts.create}
        </button>
      )}
    </div>
  );
}

const leaves = (event: FocusEvent): boolean => !event.currentTarget.contains(event.relatedTarget);
