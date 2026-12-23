import { useId, useState } from 'react';
import type { ReactNode } from 'react';
import {
  Button,
  Label,
  makeStyles,
  mergeClasses,
  Popover,
  PopoverSurface,
  Subtitle1,
  tokens,
  typographyStyles,
} from '@fluentui/react-components';
import { Info16Regular } from '@fluentui/react-icons';
import type { FieldProps } from '@eavfw/core/kit';

import { metrics } from './metrics';
import { useSharedStyles } from './shared';

export type AnyField = Omit<FieldProps<unknown>, 'onChange'>;

const useStyles = makeStyles({
  field: { display: 'flex', flexDirection: 'column', marginBottom: metrics.fieldGap, minWidth: 0 },
  withoutLabel: { marginBottom: 0 },
  top: { display: 'flex', alignItems: 'center', marginBottom: metrics.labelGap },
  label: { minWidth: 0, lineHeight: metrics.labelLineHeight, overflowWrap: 'anywhere' },
  required: {
    paddingLeft: tokens.spacingHorizontalXS,
    color: tokens.colorPaletteRedForeground3,
  },
  infoButton: { flex: 'none', height: metrics.labelLineHeight, minWidth: 0, marginLeft: '4px' },
  info: {
    boxSizing: 'border-box',
    maxWidth: metrics.descriptionMaxWidth,
    padding: '12px 24px 24px',
    borderTop: `2px solid ${tokens.colorBrandForeground1}`,
    overflowWrap: 'anywhere',
  },
  infoText: { margin: '12px 0 0' },
  errors: {
    ...typographyStyles.caption1,
    marginTop: tokens.spacingVerticalXXS,
    color: tokens.colorPaletteRedForeground1,
    overflowWrap: 'anywhere',
  },
  /** Greyed, but still a tab stop so that the value can be read and copied. */
  readOnly: {
    borderTopColor: tokens.colorNeutralStrokeDisabled,
    borderRightColor: tokens.colorNeutralStrokeDisabled,
    borderBottomColor: tokens.colorNeutralStrokeDisabled,
    borderLeftColor: tokens.colorNeutralStrokeDisabled,
    '& input, & textarea': { color: tokens.colorNeutralForegroundDisabled },
    '::after': { display: 'none' },
  },
});

/** What the control needs to belong to its label and its errors. */
export const controlProps = (field: AnyField) => ({
  id: field.id,
  'aria-required': field.required || undefined,
  'aria-invalid': field.errors.length > 0 || undefined,
  'aria-describedby': field.errors.length > 0 ? `${field.id}-errors` : undefined,
});

/** For a control that is a button, which a `<label>` cannot name on its own. */
export const labelledBy = (field: AnyField) => ({
  ...controlProps(field),
  'aria-labelledby': `${field.id}-label`,
});

export const useReadOnlyClass = (field: AnyField): string | undefined => {
  const styles = useStyles();
  return field.readOnly ? styles.readOnly : undefined;
};

export interface FieldShellProps {
  field: AnyField;
  /** The control has the label beside it. */
  hasOwnLabel?: boolean;
  children: ReactNode;
}

export function FieldShell({ field, hasOwnLabel, children }: FieldShellProps) {
  const styles = useStyles();
  const shared = useSharedStyles();
  const { label, isLabelHidden, description, errors } = field;
  const info = description && <Description label={label} {...description} />;
  return (
    <div className={mergeClasses(styles.field, isLabelHidden && styles.withoutLabel)}>
      {hasOwnLabel ? (
        <div className={shared.plainRow}>
          {children}
          {info}
        </div>
      ) : (
        <>
          <div className={isLabelHidden && !info ? shared.hidden : styles.top}>
            <Label
              id={`${field.id}-label`}
              htmlFor={field.id}
              className={mergeClasses(styles.label, isLabelHidden && shared.hidden)}
            >
              {label}
              {field.required && <RequiredMark />}
            </Label>
            {info}
          </div>
          {children}
        </>
      )}
      {errors.length > 0 && (
        <div id={`${field.id}-errors`} className={styles.errors}>
          {errors.map((error) => (
            <div key={error}>{error}</div>
          ))}
        </div>
      )}
    </div>
  );
}

export function RequiredMark() {
  const styles = useStyles();
  return (
    <span aria-hidden className={styles.required}>
      *
    </span>
  );
}

interface DescriptionProps {
  label: string;
  text: string;
  buttonLabel: string;
}

/** Shows while the pointer is on the button, and stays after a click. */
function Description({ label, text, buttonLabel }: DescriptionProps) {
  const styles = useStyles();
  const textId = useId();
  const [button, setButton] = useState<HTMLElement | null>(null);
  const [state, setState] = useState<'closed' | 'passing' | 'open'>('closed');
  const isOpen = state !== 'closed';
  return (
    <>
      <Button
        ref={setButton}
        appearance="transparent"
        size="small"
        icon={<Info16Regular />}
        className={styles.infoButton}
        aria-label={buttonLabel}
        aria-expanded={isOpen}
        aria-describedby={isOpen ? textId : undefined}
        onPointerEnter={() => setState((now) => (now === 'closed' ? 'passing' : now))}
        onPointerLeave={() => setState((now) => (now === 'passing' ? 'closed' : now))}
        onClick={() => setState('open')}
        onBlur={() => setState('closed')}
        onKeyDown={(event) => {
          if (event.key !== 'Escape' || !isOpen) return;
          event.stopPropagation();
          setState('closed');
        }}
      />
      <Popover open={isOpen} withArrow positioning={{ target: button, position: 'below' }}>
        <PopoverSurface className={styles.info}>
          <Subtitle1>{label}</Subtitle1>
          <p id={textId} className={styles.infoText}>
            {text}
          </p>
        </PopoverSurface>
      </Popover>
    </>
  );
}
