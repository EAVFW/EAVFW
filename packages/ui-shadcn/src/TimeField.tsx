import { controlProps, isPlaceholderOnly } from '@eavfw/core/kit';
import type { TimeFieldProps } from '@eavfw/core/kit';

import { control } from './cn';
import { TextField } from './fields';
import { FieldShell } from './FieldShell';

export function TimeField({ withSeconds, ...props }: TimeFieldProps) {
  if (isPlaceholderOnly(props)) return <TextField {...props} />;
  return (
    <FieldShell field={props}>
      <input
        {...controlProps(props)}
        type="time"
        step={withSeconds ? 1 : undefined}
        className={control}
        value={props.value ?? ''}
        readOnly={props.readOnly}
        onChange={(event) => props.onChange(event.target.value || null)}
      />
    </FieldShell>
  );
}
