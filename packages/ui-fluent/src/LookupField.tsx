import { useRef, useState } from 'react';
import type { FocusEvent, KeyboardEvent } from 'react';
import {
  Button,
  Input,
  makeStyles,
  mergeClasses,
  Popover,
  PopoverSurface,
  Spinner,
  tokens,
  typographyStyles,
} from '@fluentui/react-components';
import {
  Add20Regular,
  Checkmark16Regular,
  ChevronDown20Regular,
  Dismiss20Regular,
} from '@fluentui/react-icons';
import { controlProps } from '@eavfw/core/kit';
import type { LookupFieldProps } from '@eavfw/core/kit';

import { FieldShell } from './FieldShell';
import { metrics } from './metrics';
import { useSharedStyles } from './shared';

const useStyles = makeStyles({
  input: { width: '100%', minWidth: 0 },
  clear: { minWidth: 0, width: '20px', padding: 0 },
  surface: { boxSizing: 'border-box', padding: 0, zIndex: 1 },
  list: {
    maxHeight: metrics.lookupListHeight,
    overflowY: 'auto',
    margin: 0,
    padding: '4px',
    listStyleType: 'none',
  },
  option: {
    ...typographyStyles.body1,
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    padding: '6px 8px',
    borderRadius: tokens.borderRadiusMedium,
    cursor: 'pointer',
    ':hover': { backgroundColor: tokens.colorNeutralBackground1Hover },
  },
  active: { outline: `2px solid ${tokens.colorStrokeFocus2}`, outlineOffset: '-2px' },
  mark: { flex: 'none', width: '16px', display: 'flex' },
  note: { padding: '10px 12px' },
  footer: { borderTop: `1px solid ${tokens.colorNeutralStroke2}`, padding: '4px' },
  create: { width: '100%', justifyContent: 'flex-start' },
});

/** Shows the chosen name until something is typed. */
export function LookupField(props: LookupFieldProps) {
  const { options, isOpen, onOpenChange, onLeave, onSelect, onCreate, readOnly, texts } = props;
  const styles = useStyles();
  const [box, setBox] = useState<HTMLElement | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const active = options[Math.min(activeIndex, options.length - 1)];
  const listId = `${props.id}-list`;

  const open = () => {
    if (readOnly || isOpen) return;
    setActiveIndex(0);
    onOpenChange(true);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && isOpen) {
      event.stopPropagation();
      onOpenChange(false);
    }
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step) {
      event.preventDefault();
      if (!isOpen) open();
      else setActiveIndex(Math.max(0, Math.min(activeIndex + step, options.length - 1)));
    }
    if (event.key === 'Enter' && isOpen && active) {
      event.preventDefault();
      onSelect(active);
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
      <div ref={setBox} onBlur={onBlur}>
        <Input
          {...controlProps(props)}
          ref={input}
          role="combobox"
          aria-expanded={isOpen}
          aria-autocomplete="list"
          aria-controls={isOpen ? listId : undefined}
          aria-activedescendant={isOpen && active ? `${listId}-${active.id}` : undefined}
          autoComplete="off"
          className={styles.input}
          placeholder={isOpen ? texts.search : (props.placeholder ?? undefined)}
          disabled={readOnly}
          value={props.search ?? props.selectedLabel}
          onClick={open}
          onKeyDown={onKeyDown}
          onChange={(_, data) => {
            open();
            setActiveIndex(0);
            props.onSearch(data.value);
          }}
          contentAfter={
            props.value === null || readOnly ? (
              <ChevronDown20Regular aria-hidden />
            ) : (
              <Button
                appearance="transparent"
                size="small"
                icon={<Dismiss20Regular />}
                className={styles.clear}
                aria-label={texts.clear}
                title={texts.clear}
                onClick={(event) => {
                  event.stopPropagation();
                  onSelect(null);
                  input.current?.focus();
                }}
              />
            )
          }
        />
        <Popover
          inline
          open={isOpen}
          unstable_disableAutoFocus
          positioning={{
            target: box,
            position: 'below',
            align: 'start',
            offset: 2,
            matchTargetSize: 'width',
          }}
        >
          <PopoverSurface
            className={styles.surface}
            // Focus stays in the field.
            onMouseDown={(event) => event.preventDefault()}
          >
            <LookupList
              {...props}
              onCreate={onCreate && create}
              listId={listId}
              activeId={active?.id ?? null}
            />
          </PopoverSurface>
        </Popover>
      </div>
    </FieldShell>
  );
}

interface LookupListProps extends LookupFieldProps {
  listId: string;
  activeId: string | null;
}

function LookupList(props: LookupListProps) {
  const { listId, activeId, options, value, isLoading, onSelect, onCreate, texts } = props;
  const styles = useStyles();
  const shared = useSharedStyles();
  const showActive = (option: HTMLElement | null) => option?.scrollIntoView({ block: 'nearest' });
  return (
    <>
      <ul
        id={listId}
        role="listbox"
        aria-label={props.label}
        className={options.length > 0 ? styles.list : shared.hidden}
      >
        {options.map((option) => (
          <li
            key={option.id}
            id={`${listId}-${option.id}`}
            ref={option.id === activeId ? showActive : undefined}
            role="option"
            aria-selected={option.id === value}
            className={mergeClasses(styles.option, option.id === activeId && styles.active)}
            onClick={() => onSelect(option)}
          >
            <span className={styles.mark}>
              {option.id === value && <Checkmark16Regular aria-hidden />}
            </span>
            <span className={shared.cutText}>{option.label}</span>
          </li>
        ))}
      </ul>
      {isLoading && (
        <div role="status" className={styles.note}>
          <Spinner size="tiny" label={texts.loading} />
        </div>
      )}
      {!isLoading && options.length === 0 && <div className={styles.note}>{texts.empty}</div>}
      {onCreate && (
        <div className={styles.footer}>
          <Button
            appearance="subtle"
            icon={<Add20Regular />}
            className={styles.create}
            onClick={onCreate}
          >
            {texts.create}
          </Button>
        </div>
      )}
    </>
  );
}
