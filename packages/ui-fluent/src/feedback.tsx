import {
  Button as FluentButton,
  makeStyles,
  mergeClasses,
  MessageBar,
  MessageBarActions,
  MessageBarBody,
  MessageBarTitle,
  ProgressBar,
  Skeleton,
  SkeletonItem,
  Spinner,
  tokens,
} from '@fluentui/react-components';
import { Dismiss16Regular } from '@fluentui/react-icons';
import type { ButtonProps, LoadingProps, MessageProps, ProgressProps } from '@eavfw/core/kit';

import { metrics } from './metrics';
import { useSharedStyles } from './shared';

const useStyles = makeStyles({
  message: { margin: `${metrics.cardMargin} 0` },
  messageBody: { overflowWrap: 'anywhere' },
  progress: { position: 'absolute', inset: '0 0 auto', zIndex: 1 },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: metrics.fieldGap,
    margin: metrics.cardMargin,
    padding: `${metrics.cardPaddingBlock} ${metrics.cardPaddingInline}`,
  },
  formTitle: { width: metrics.shimmerTitleWidth, height: metrics.shimmerTitleHeight },
  formLine: { width: metrics.shimmerLineWidth, height: metrics.shimmerLineHeight },
  inline: { display: 'inline-flex', padding: '8px 0' },
  button: {
    minWidth: metrics.buttonMinWidth,
    padding: '5px 8px',
    borderRadius: tokens.borderRadiusSmall,
  },
  secondary: {
    borderTopColor: tokens.colorNeutralStrokeAccessible,
    borderRightColor: tokens.colorNeutralStrokeAccessible,
    borderBottomColor: tokens.colorNeutralStrokeAccessible,
    borderLeftColor: tokens.colorNeutralStrokeAccessible,
  },
  danger: {
    backgroundColor: tokens.colorPaletteRedBackground3,
    color: tokens.colorNeutralForegroundOnBrand,
    ':hover': { backgroundColor: tokens.colorPaletteRedForeground1 },
    ':hover:active': { backgroundColor: tokens.colorPaletteRedForeground1 },
  },
});

export function Message({ intent, title, close, children }: MessageProps) {
  const styles = useStyles();
  const isUrgent = intent === 'error' || intent === 'warning';
  return (
    <div role={isUrgent ? 'alert' : 'status'} className={styles.message}>
      <MessageBar intent={intent}>
        <MessageBarBody className={styles.messageBody}>
          <MessageBarTitle>{title}</MessageBarTitle>
          {children}
        </MessageBarBody>
        {close && (
          <MessageBarActions
            containerAction={
              <FluentButton
                appearance="transparent"
                icon={<Dismiss16Regular />}
                aria-label={close.label}
                onClick={close.onClose}
              />
            }
          />
        )}
      </MessageBar>
    </div>
  );
}

export function Progress({ label, isActive }: ProgressProps) {
  const styles = useStyles();
  if (!isActive) return null;
  return (
    <ProgressBar
      data-region="progress"
      aria-label={label}
      thickness="large"
      shape="square"
      className={styles.progress}
    />
  );
}

export function Loading({ label, shape }: LoadingProps) {
  const styles = useStyles();
  const shared = useSharedStyles();
  if (shape === 'inline') {
    return (
      <div role="status" className={styles.inline}>
        <Spinner size="tiny" label={label} />
      </div>
    );
  }
  return (
    <div role="status">
      <span className={shared.hidden}>{label}</span>
      <Skeleton aria-hidden aria-label={label} className={styles.form}>
        <SkeletonItem className={styles.formTitle} />
        <SkeletonItem className={styles.formLine} />
        <SkeletonItem className={styles.formLine} />
      </Skeleton>
    </div>
  );
}

export function Button({ children, onClick, intent = 'secondary', disabled, busy }: ButtonProps) {
  const styles = useStyles();
  const isOff = disabled || busy;
  return (
    <FluentButton
      appearance={intent === 'secondary' ? 'secondary' : 'primary'}
      disabled={disabled}
      disabledFocusable={busy}
      aria-busy={busy || undefined}
      icon={busy ? <Spinner size="extra-tiny" aria-hidden /> : undefined}
      className={mergeClasses(
        styles.button,
        intent === 'secondary' && !isOff && styles.secondary,
        intent === 'danger' && !isOff && styles.danger,
      )}
      onClick={onClick}
    >
      {children}
    </FluentButton>
  );
}
