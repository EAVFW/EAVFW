import { Button, makeStyles, tokens } from '@fluentui/react-components';
import { Dismiss20Regular } from '@fluentui/react-icons';

const useStyles = makeStyles({
  button: {
    flex: 'none',
    width: '20px',
    minWidth: 0,
    height: '20px',
    padding: 0,
    color: tokens.colorNeutralForeground1,
  },
});

export function CloseButton({ label, onClick }: { label: string; onClick: () => void }) {
  const styles = useStyles();
  return (
    <Button
      appearance="transparent"
      icon={<Dismiss20Regular />}
      aria-label={label}
      className={styles.button}
      onClick={onClick}
    />
  );
}
