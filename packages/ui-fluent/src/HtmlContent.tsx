import { makeStyles } from '@fluentui/react-components';
import type { HtmlContentProps } from '@eavfw/core/kit';

const useStyles = makeStyles({ content: { minWidth: 0, overflowWrap: 'anywhere' } });

export function HtmlContent({ html }: HtmlContentProps) {
  const styles = useStyles();
  return <div className={styles.content} dangerouslySetInnerHTML={{ __html: html }} />;
}
