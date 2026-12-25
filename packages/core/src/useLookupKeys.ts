import { useRef, useState } from 'react';
import type { ChangeEvent, FocusEvent, KeyboardEvent, MouseEvent } from 'react';

import { controlProps } from './controlProps';
import type { LookupFieldProps, LookupOption } from './kit';

/**
 * How a lookup behaves: one text field that opens a list, where the focus stays while arrows, Enter
 * and Escape work in the list. No option is active until an arrow or a typed text asks for one, so
 * Enter chooses nothing by accident.
 */
export function useLookupKeys(lookup: LookupFieldProps) {
  const { options, isOpen, onOpenChange, onLeave, onSelect, readOnly, search } = lookup;
  const input = useRef<HTMLInputElement>(null);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const last = options.length - 1;
  const active = activeIndex === null ? null : (options[Math.min(activeIndex, last)] ?? null);
  const listId = `${lookup.id}-list`;
  const optionId = (option: LookupOption) => `${listId}-${option.id}`;

  const open = () => {
    if (readOnly || isOpen) return;
    setActiveIndex(null);
    onOpenChange(true);
  };
  const move = (step: number) => {
    const next = activeIndex === null ? 0 : activeIndex + step;
    setActiveIndex(Math.max(0, Math.min(next, last)));
  };
  const confirm = () => {
    if (active) onSelect(active);
    else if (search === null) onOpenChange(false);
    else if (search.trim() === '') onLeave();
  };
  const onInputKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step === undefined && (event.key !== 'Enter' || !isOpen)) return;
    event.preventDefault();
    if (step === undefined) confirm();
    else if (isOpen) move(step);
    else open();
  };
  /** What is pressed goes away, so the focus has to be somewhere it can come back to. */
  const fromField = (action: () => void) => () => {
    input.current?.focus();
    action();
  };
  return {
    /** For the element around the field and its list. */
    boxProps: {
      onKeyDown: (event: KeyboardEvent) => {
        if (event.key !== 'Escape' || !isOpen) return;
        // Or it closes a dialog around it too.
        event.stopPropagation();
        event.preventDefault();
        fromField(() => onOpenChange(false))();
      },
      onBlur: (event: FocusEvent) => {
        if (isOpen && !event.currentTarget.contains(event.relatedTarget)) onLeave();
      },
    },
    inputProps: {
      ...controlProps(lookup),
      ref: input,
      role: 'combobox',
      'aria-expanded': isOpen,
      'aria-autocomplete': 'list' as const,
      'aria-controls': isOpen ? listId : undefined,
      'aria-activedescendant': isOpen && active ? optionId(active) : undefined,
      autoComplete: 'off',
      readOnly,
      value: search ?? lookup.selectedLabel,
      onClick: (event: MouseEvent<HTMLInputElement>) => {
        if (readOnly || isOpen) return;
        open();
        // So typing starts a new search.
        event.currentTarget.select();
      },
      onKeyDown: readOnly ? undefined : onInputKeyDown,
      onChange: (event: ChangeEvent<HTMLInputElement>) => {
        const { value } = event.target;
        open();
        setActiveIndex(value.trim() === '' ? null : 0);
        lookup.onSearch(value);
      },
    },
    listProps: {
      id: listId,
      role: 'listbox',
      'aria-label': lookup.label,
      // Focus stays in the field, or leaving it would close the list before the click.
      onMouseDown: (event: MouseEvent) => event.preventDefault(),
    },
    optionProps: (option: LookupOption) => ({
      id: optionId(option),
      role: 'option',
      'aria-selected': option.id === lookup.value,
      onClick: () => onSelect(option),
    }),
    active,
    /** Null when there is nothing to clear, or it is locked. */
    clear: lookup.value === null || readOnly ? null : fromField(() => onSelect(null)),
    /** Null when the user cannot create a record from here. */
    create: lookup.onCreate && fromField(lookup.onCreate),
  };
}

export type LookupKeys = ReturnType<typeof useLookupKeys>;
