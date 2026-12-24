import { Input, makeStyles, mergeClasses } from '@fluentui/react-components';
import { controlProps, isPlaceholderOnly } from '@eavfw/core/kit';
import type { TimeFieldProps } from '@eavfw/core/kit';

import { TextField } from './fields';
import { FieldShell, useReadOnlyClass } from './FieldShell';

const useStyles = makeStyles({ input: { width: '100%', minWidth: 0 } });

export function TimeField({ withSeconds, ...props }: TimeFieldProps) {
  const styles = useStyles();
  const readOnly = useReadOnlyClass(props);
  if (isPlaceholderOnly(props)) return <TextField {...props} />;
  return (
    <FieldShell field={props}>
      <Input
        {...controlProps(props)}
        type="time"
        step={withSeconds ? 1 : undefined}
        className={mergeClasses(styles.input, readOnly)}
        value={props.value ?? ''}
        readOnly={props.readOnly}
        onChange={(_, data) => props.onChange(data.value || null)}
      />
    </FieldShell>
  );
}
