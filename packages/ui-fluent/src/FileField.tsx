import { Button, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { fileInputProps } from '@eavfw/core/kit';
import type { FileFieldProps } from '@eavfw/core/kit';

import { FieldShell } from './FieldShell';
import { metrics } from './metrics';
import { useSharedStyles } from './shared';

const useStyles = makeStyles({
  row: {
    position: 'relative',
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: '8px',
    '& input:focus-visible + label': { outline: `2px solid ${tokens.colorStrokeFocus2}` },
  },
  choose: {
    padding: '5px 8px',
    border: `1px solid ${tokens.colorNeutralStrokeAccessible}`,
    borderRadius: tokens.borderRadiusSmall,
    cursor: 'pointer',
  },
  name: { minWidth: 0, overflowWrap: 'anywhere' },
  link: { color: metrics.linkColour },
});

export function FileField(props: FileFieldProps) {
  const { id, value, readOnly, placeholder, onChange, texts } = props;
  const styles = useStyles();
  const shared = useSharedStyles();
  return (
    <FieldShell field={props}>
      <div className={styles.row}>
        <input {...fileInputProps(props)} className={shared.hidden} />
        {!readOnly && (
          <label htmlFor={id} className={styles.choose}>
            {texts.choose}
          </label>
        )}
        {value?.href ? (
          <a href={value.href} className={mergeClasses(styles.name, styles.link)}>
            {value.name}
          </a>
        ) : (
          <span className={styles.name}>{value?.name ?? placeholder}</span>
        )}
        {value && !readOnly && (
          <Button appearance="transparent" onClick={() => onChange(null)}>
            {texts.remove}
          </Button>
        )}
      </div>
    </FieldShell>
  );
}
