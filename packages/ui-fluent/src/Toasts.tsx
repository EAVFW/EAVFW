import { makeStyles } from '@fluentui/react-components';
import type { ToastsProps } from '@eavfw/core/kit';

import { Message } from './feedback';
import { metrics } from './metrics';

const useStyles = makeStyles({
  area: {
    position: 'fixed',
    right: metrics.stackGap,
    bottom: metrics.stackGap,
    maxWidth: `calc(100% - 2 * ${metrics.stackGap})`,
    width: metrics.toastWidth,
    // Over dialogs too.
    zIndex: 1000001,
  },
});

export function Toasts({ items, closeLabel, onClose }: ToastsProps) {
  const styles = useStyles();
  return (
    <div data-region="toasts" aria-live="polite" className={styles.area}>
      {items.map(({ key, intent, title, text }) => (
        <Message
          key={key}
          intent={intent}
          title={title}
          close={{ label: closeLabel, onClose: () => onClose(key) }}
        >
          {text}
        </Message>
      ))}
    </div>
  );
}
