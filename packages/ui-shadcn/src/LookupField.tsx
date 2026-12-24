import { useEffect, useRef, useState } from 'react';
import type { FocusEvent, KeyboardEvent } from 'react';
import * as Popover from '@radix-ui/react-popover';
import { Check, ChevronDown, Plus, X } from 'lucide-react';
import { controlProps } from '@eavfw/core/kit';
import type { LookupFieldProps } from '@eavfw/core/kit';

import { cn, control, insetFocusRing } from './cn';
import { FieldShell } from './FieldShell';
import { IconButton } from './ui/button';
import { PopoverBox, PopoverRoot } from './ui/popover';

/**
 * Shows the chosen name until something is typed. The list stays beside the field in the document,
 * so Tab goes from the field to "create" and on to the next field.
 */
export function LookupField(props: LookupFieldProps) {
  const { options, isOpen, onOpenChange, onLeave, onSelect, onCreate, readOnly, texts } = props;
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const listId = `${props.id}-list`;
  const activeIndex = Math.min(active, options.length - 1);

  const onKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step) {
      event.preventDefault();
      if (isOpen) setActive(Math.max(0, Math.min(activeIndex + step, options.length - 1)));
      else onOpenChange(true);
    }
    if (event.key === 'Enter' && isOpen && options[activeIndex]) {
      event.preventDefault();
      onSelect(options[activeIndex]);
    }
  };
  const onBlur = (event: FocusEvent) => {
    if (isOpen && !event.currentTarget.contains(event.relatedTarget)) onLeave();
  };
  /** The button goes away with the list, so focus has to be somewhere it can come back to. */
  const create = () => {
    input.current?.focus();
    onCreate?.();
  };
  return (
    <FieldShell field={props}>
      <div onBlur={onBlur}>
        <PopoverRoot open={isOpen} onOpenChange={onOpenChange}>
          <Popover.Anchor className="relative">
            <input
              {...controlProps(props)}
              ref={input}
              role="combobox"
              aria-expanded={isOpen}
              aria-controls={isOpen ? listId : undefined}
              aria-activedescendant={
                isOpen && activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined
              }
              autoComplete="off"
              placeholder={isOpen ? texts.search : (props.placeholder ?? texts.choose)}
              readOnly={readOnly}
              value={props.search ?? props.selectedLabel}
              className={cn(control, 'truncate pr-16')}
              onClick={(event) => {
                if (readOnly || isOpen) return;
                onOpenChange(true);
                // So typing starts a new search.
                event.currentTarget.select();
              }}
              onKeyDown={readOnly ? undefined : onKeyDown}
              onChange={(event) => {
                setActive(0);
                if (!isOpen) onOpenChange(true);
                props.onSearch(event.target.value);
              }}
            />
            <ChevronDown
              aria-hidden
              className="pointer-events-none absolute right-3 top-2.5 h-4 w-4 text-muted-foreground"
            />
            {props.value !== null && !readOnly && (
              <IconButton
                label={texts.clear}
                size="tiny"
                className="absolute right-8 top-1.5 text-muted-foreground"
                onClick={() => {
                  onSelect(null);
                  input.current?.focus();
                }}
              >
                <X aria-hidden className="h-4 w-4" />
              </IconButton>
            )}
          </Popover.Anchor>
          <PopoverBox
            role="group"
            aria-label={props.label}
            sideOffset={4}
            className="w-[var(--radix-popover-trigger-width)] overflow-hidden p-0"
            onOpenAutoFocus={(event) => event.preventDefault()}
            onCloseAutoFocus={(event) => event.preventDefault()}
            // Leaving is told by the focus, which moves before a click does anything.
            onInteractOutside={(event) => event.preventDefault()}
            // Focus stays in the field.
            onMouseDown={(event) => event.preventDefault()}
          >
            <LookupList
              {...props}
              onCreate={onCreate && create}
              listId={listId}
              activeIndex={activeIndex}
            />
          </PopoverBox>
        </PopoverRoot>
      </div>
    </FieldShell>
  );
}

function LookupList(props: LookupFieldProps & { listId: string; activeIndex: number }) {
  const { listId, activeIndex, options, value, isLoading, onSelect, onCreate, texts } = props;
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => {
    list.current?.children[activeIndex]?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);
  return (
    <>
      <ul
        ref={list}
        id={listId}
        role="listbox"
        aria-label={props.label}
        className="m-0 max-h-64 list-none overflow-y-auto p-1 empty:hidden"
      >
        {options.map((option, index) => (
          <li
            key={option.id}
            id={`${listId}-${index}`}
            role="option"
            aria-selected={option.id === value}
            onClick={() => onSelect(option)}
            className={cn(
              'flex cursor-pointer items-center gap-2 rounded-sm px-2.5 py-2 hover:bg-accent',
              index === activeIndex && 'bg-accent text-accent-foreground',
            )}
          >
            <span className="min-w-0 flex-1 truncate">{option.label}</span>
            {option.id === value && <Check aria-hidden className="h-4 w-4 shrink-0 text-primary" />}
          </li>
        ))}
      </ul>
      {isLoading && (
        <p role="status" className="m-0 px-3.5 py-3 text-muted-foreground">
          {texts.loading}
        </p>
      )}
      {!isLoading && options.length === 0 && (
        <p className="m-0 px-3.5 py-3 text-muted-foreground">{texts.empty}</p>
      )}
      {onCreate && (
        <div className="border-t border-border p-1">
          <button
            type="button"
            onClick={onCreate}
            // The box around it would send focus round in a ring.
            onKeyDown={(event) => event.key === 'Tab' && event.stopPropagation()}
            className={cn(
              'flex w-full cursor-pointer items-center gap-2 rounded-sm px-2.5 py-2 text-left font-medium text-primary hover:bg-accent',
              insetFocusRing,
            )}
          >
            <Plus aria-hidden className="h-4 w-4" />
            {texts.create}
          </button>
        </div>
      )}
    </>
  );
}
