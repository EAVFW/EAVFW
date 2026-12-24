import { useState } from 'react';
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
import { useLookupKeys } from '@eavfw/core/kit';
import type { LookupFieldProps, LookupKeys } from '@eavfw/core/kit';

import { FieldShell, useReadOnlyClass } from './FieldShell';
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
  const { isOpen, texts } = props;
  const styles = useStyles();
  const readOnly = useReadOnlyClass(props);
  const [box, setBox] = useState<HTMLElement | null>(null);
  const keys = useLookupKeys(props);
  return (
    <FieldShell field={props}>
      <div ref={setBox} {...keys.boxProps}>
        <Input
          {...keys.inputProps}
          className={mergeClasses(styles.input, readOnly)}
          placeholder={isOpen ? texts.search : (props.placeholder ?? undefined)}
          contentAfter={
            keys.clear ? (
              <Button
                appearance="transparent"
                size="small"
                icon={<Dismiss20Regular />}
                className={styles.clear}
                aria-label={texts.clear}
                title={texts.clear}
                onClick={keys.clear}
              />
            ) : (
              <ChevronDown20Regular aria-hidden />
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
            <LookupList {...props} keys={keys} />
          </PopoverSurface>
        </Popover>
      </div>
    </FieldShell>
  );
}

function LookupList({ keys, ...props }: LookupFieldProps & { keys: LookupKeys }) {
  const { options, value, isLoading, texts } = props;
  const styles = useStyles();
  const shared = useSharedStyles();
  const showActive = (option: HTMLElement | null) => option?.scrollIntoView({ block: 'nearest' });
  return (
    <>
      <ul {...keys.listProps} className={options.length > 0 ? styles.list : shared.hidden}>
        {options.map((option) => (
          <li
            key={option.id}
            {...keys.optionProps(option)}
            ref={option === keys.active ? showActive : undefined}
            className={mergeClasses(styles.option, option === keys.active && styles.active)}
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
      {keys.create && (
        <div className={styles.footer}>
          <Button
            appearance="subtle"
            icon={<Add20Regular />}
            className={styles.create}
            onClick={keys.create}
          >
            {texts.create}
          </Button>
        </div>
      )}
    </>
  );
}
