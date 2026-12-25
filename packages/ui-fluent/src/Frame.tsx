import { makeStyles, mergeClasses } from '@fluentui/react-components';
import type { FrameProps } from '@eavfw/core/kit';

import { metrics } from './metrics';

const useStyles = makeStyles({
  frame: { height: '100%', display: 'flex', flexDirection: 'column' },
  below: { position: 'relative', flex: '1 1 0', minHeight: 0, display: 'flex' },
  page: { flex: '1 1 0', minWidth: 0, display: 'flex', flexDirection: 'column' },
  messages: { padding: `0 ${metrics.cardMargin}` },
  rest: { position: 'relative', flex: '1 1 0', minHeight: 0 },
  content: {
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'auto',
    // A short page still reaches the bottom of the window; a long one scrolls.
    '& > *': { flexShrink: 0 },
    '& > [role=tabpanel]': { flexGrow: 1, display: 'flex', flexDirection: 'column' },
  },
  contentFills: { overflow: 'hidden' },
});

export function Frame(props: FrameProps) {
  const styles = useStyles();
  return (
    <div className={styles.frame}>
      {props.topBar}
      <div className={styles.below}>
        {props.navigation}
        <main className={styles.page}>
          {props.commands}
          <div data-region="messages" className={styles.messages}>
            {props.messages}
          </div>
          <div className={styles.rest}>
            {props.progress}
            <div
              data-region="content"
              className={mergeClasses(
                styles.content,
                props.contentFillsHeight && styles.contentFills,
              )}
            >
              {props.header}
              {props.children}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
