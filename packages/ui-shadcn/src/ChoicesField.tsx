import { controlProps } from '@eavfw/core/kit';
import type { ChoicesFieldProps } from '@eavfw/core/kit';

import { cn, control } from './cn';
import { FieldShell } from './FieldShell';

export function ChoicesField(props: ChoicesFieldProps) {
  return (
    <FieldShell field={props}>
      <select
        {...controlProps(props)}
        multiple
        className={cn(control, 'h-auto py-2')}
        value={(props.value ?? []).map(String)}
        disabled={props.readOnly}
        onChange={(event) => {
          const chosen = [...event.target.selectedOptions].map((option) => Number(option.value));
          props.onChange(chosen.length > 0 ? chosen : null);
        }}
      >
        {props.options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </FieldShell>
  );
}
