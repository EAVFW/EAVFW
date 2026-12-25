import { useId, useState } from 'react';
import type { ReactNode } from 'react';
import {
  Button,
  Label,
  Link,
  makeStyles,
  mergeClasses,
  Popover,
  PopoverSurface,
  Subtitle1,
  tokens,
  typographyStyles,
} from '@fluentui/react-components';
import { Info16Regular } from '@fluentui/react-icons';
import { controlProps, followLink, focusProps } from '@eavfw/core/kit';
import type { AnyField, FieldFrameProps, FieldLink } from '@eavfw/core/kit';

import { metrics } from './metrics';
import { useSharedStyles } from './shared';

const useStyles = makeStyles({
  field: { display: 'flex', flexDirection: 'column', marginBottom: metrics.fieldGap, minWidth: 0 },
  withoutLabel: { marginBottom: 0 },
  body: { display: 'flex', flexDirection: 'column', minWidth: 0 },
  /** The control takes the room there is. */
  sized: { '& > :last-child': { flexGrow: 1 } },
  top: { display: 'flex', alignItems: 'center', marginBottom: metrics.labelGap },
  label: { minWidth: 0, lineHeight: metrics.labelLineHeight, overflowWrap: 'anywhere' },
  required: {
    paddingLeft: tokens.spacingHorizontalXS,
    color: tokens.colorPaletteRedForeground3,
  },
  infoButton: {
    flex: 'none',
    width: metrics.descriptionButtonWidth,
    minWidth: 0,
    maxWidth: 'none',
    height: metrics.descriptionButtonHeight,
    // Taller than the label, without moving the control below.
    marginBottom: `calc(${metrics.labelLineHeight} - ${metrics.descriptionButtonHeight})`,
  },
  infoIcon: { color: tokens.colorBrandForeground1 },
  info: {
    boxSizing: 'border-box',
    maxWidth: metrics.descriptionMaxWidth,
    padding: '12px 24px 24px',
    borderTop: `2px solid ${tokens.colorBrandForeground1}`,
    overflowWrap: 'anywhere',
  },
  infoText: { margin: '38px 20px 20px' },
  errors: {
    ...typographyStyles.caption1,
    marginTop: tokens.spacingVerticalXXS,
    color: tokens.colorPaletteRedForeground1,
    overflowWrap: 'anywhere',
  },
  warnings: { color: tokens.colorPaletteDarkOrangeForeground1 },
  link: { ...typographyStyles.caption1, marginLeft: tokens.spacingHorizontalS },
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
  const info = (
    <>
      {description && <Description label={label} {...description} />}
      {field.link && <LinkBeside {...field.link} />}
    </>
  );
  const isTopHidden = isLabelHidden && !description && !field.link;
  return (
    <div
      className={mergeClasses(styles.field, isLabelHidden && styles.withoutLabel)}
      style={field.css}
      {...focusProps(field)}
    >
      {hasOwnLabel ? (
        <div className={shared.plainRow} style={field.bodyCss}>
          {children}
          {info}
        </div>
      ) : (
        <div
          className={mergeClasses(styles.body, field.bodyCss && styles.sized)}
          style={field.bodyCss}
        >
          <div className={isTopHidden ? shared.hidden : styles.top}>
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
        </div>
      )}
      {errors.length > 0 && (
        <div id={`${field.id}-errors`} className={styles.errors}>
          {errors.map((error) => (
            <div key={error}>{error}</div>
          ))}
        </div>
      )}
      {!!field.warnings?.length && (
        <div id={`${field.id}-warnings`} className={mergeClasses(styles.errors, styles.warnings)}>
          {field.warnings.map((warning) => (
            <div key={warning}>{warning}</div>
          ))}
        </div>
      )}
    </div>
  );
}

function LinkBeside({ href, label, onNavigate }: FieldLink) {
  const styles = useStyles();
  return (
    <Link
      href={href}
      className={styles.link}
      onClick={onNavigate && followLink(() => onNavigate(href))}
    >
      {label}
    </Link>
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

/** Shows while the pointer is on the button, and stays while the button has focus. */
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
        icon={<Info16Regular className={styles.infoIcon} />}
        className={styles.infoButton}
        aria-label={buttonLabel}
        aria-expanded={isOpen}
        aria-describedby={isOpen ? textId : undefined}
        onPointerEnter={() => setState((now) => (now === 'closed' ? 'passing' : now))}
        onPointerLeave={() => setState((now) => (now === 'passing' ? 'closed' : now))}
        onFocus={() => setState('open')}
        onClick={() => setState('open')}
        onBlur={() => setState('closed')}
        onKeyDown={(event) => {
          if (event.key !== 'Escape' || !isOpen) return;
          event.stopPropagation();
          setState('closed');
        }}
      />
      <Popover
        open={isOpen}
        withArrow
        positioning={{ target: button, position: 'below', align: 'start' }}
      >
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

export function FieldFrame({ children, ...field }: FieldFrameProps) {
  return <FieldShell field={field}>{children}</FieldShell>;
}
