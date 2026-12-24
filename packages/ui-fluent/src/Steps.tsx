import { Button, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { ChevronCircleDown24Filled, ChevronCircleDown24Regular } from '@fluentui/react-icons';
import type { StepsProps } from '@eavfw/core/kit';

import { metrics } from './metrics';
import { IsInStepsContext, useSharedStyles } from './shared';

const STACKED = `@media (max-width: ${metrics.stackColumnsUpTo})`;

const useStyles = makeStyles({
  root: { display: 'flex', gap: metrics.stackGap, [STACKED]: { flexDirection: 'column' } },
  list: {
    flex: 'none',
    maxWidth: '35%',
    margin: 0,
    padding: 0,
    listStyleType: 'none',
    [STACKED]: { maxWidth: '100%' },
  },
  step: {
    position: 'relative',
    width: '100%',
    minWidth: 0,
    paddingInline: tokens.spacingHorizontalMNudge,
    justifyContent: 'flex-start',
    textAlign: 'start',
    fontWeight: tokens.fontWeightRegular,
    overflowWrap: 'anywhere',
  },
  current: {
    fontWeight: tokens.fontWeightSemibold,
    '::before': {
      content: '""',
      position: 'absolute',
      left: 0,
      top: tokens.spacingVerticalS,
      bottom: tokens.spacingVerticalS,
      width: tokens.strokeWidthThicker,
      borderRadius: tokens.borderRadiusCircular,
      backgroundColor: tokens.colorCompoundBrandStroke,
    },
  },
  content: { flexGrow: 1, minWidth: 0 },
});

export function Steps(props: StepsProps) {
  const { label, items, currentKey, onSelect, doneLabel, children } = props;
  const styles = useStyles();
  const shared = useSharedStyles();
  return (
    <div className={styles.root}>
      <ol aria-label={label} className={styles.list}>
        {items.map((step) => {
          const isCurrent = step.key === currentKey;
          const Icon = step.isDone ? ChevronCircleDown24Filled : ChevronCircleDown24Regular;
          return (
            <li key={step.key}>
              <Button
                appearance="transparent"
                size="large"
                aria-current={isCurrent ? 'step' : undefined}
                disabled={step.isDisabled}
                icon={<Icon aria-hidden />}
                className={mergeClasses(styles.step, isCurrent && styles.current)}
                onClick={() => onSelect(step.key)}
              >
                <span>
                  {step.title}
                  {step.isDone && <span className={shared.hidden}> {doneLabel}</span>}
                </span>
              </Button>
            </li>
          );
        })}
      </ol>
      <div className={styles.content}>
        <IsInStepsContext.Provider value>{children}</IsInStepsContext.Provider>
      </div>
    </div>
  );
}
