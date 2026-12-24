import { Button, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { Checkmark16Regular } from '@fluentui/react-icons';
import type { StepsProps } from '@eavfw/core/kit';

import { useSharedStyles } from './shared';

const useStyles = makeStyles({
  list: { display: 'flex', flexWrap: 'wrap', margin: 0, padding: 0, listStyleType: 'none' },
  step: { minWidth: 0, fontWeight: tokens.fontWeightRegular, overflowWrap: 'anywhere' },
  current: {
    fontWeight: tokens.fontWeightSemibold,
    borderBottom: `2px solid ${tokens.colorBrandStroke1}`,
  },
});

export function Steps({ label, items, currentKey, onSelect, doneLabel }: StepsProps) {
  const styles = useStyles();
  const shared = useSharedStyles();
  return (
    <ol aria-label={label} className={styles.list}>
      {items.map((step) => {
        const isCurrent = step.key === currentKey;
        return (
          <li key={step.key}>
            <Button
              appearance="transparent"
              aria-current={isCurrent ? 'step' : undefined}
              disabled={step.isDisabled}
              icon={step.isDone ? <Checkmark16Regular aria-hidden /> : undefined}
              className={mergeClasses(styles.step, isCurrent && styles.current)}
              onClick={() => onSelect(step.key)}
            >
              {step.title}
              {step.isDone && <span className={shared.hidden}> {doneLabel}</span>}
            </Button>
          </li>
        );
      })}
    </ol>
  );
}
