import { Dropdown, makeStyles, Option } from '@fluentui/react-components';
import type { ChoicesFieldProps } from '@eavfw/core/kit';

import { FieldShell, labelledBy } from './FieldShell';
import { useSharedStyles } from './shared';

const useStyles = makeStyles({ input: { width: '100%', minWidth: 0 } });

export function ChoicesField(props: ChoicesFieldProps) {
  const { options, placeholder, readOnly, onChange } = props;
  const styles = useStyles();
  const shared = useSharedStyles();
  const chosen = options.filter((option) => props.value?.includes(option.value));
  const shown = chosen.map((option) => option.label).join(', ');
  return (
    <FieldShell field={props}>
      <Dropdown
        multiselect
        clearButton={null}
        {...labelledBy(props)}
        className={styles.input}
        button={{ children: <span className={shared.cutText}>{shown || placeholder}</span> }}
        placeholder={placeholder ?? undefined}
        disabled={readOnly}
        value={shown}
        selectedOptions={chosen.map((option) => String(option.value))}
        onOptionSelect={(_, { selectedOptions }) =>
          onChange(selectedOptions.length > 0 ? selectedOptions.map(Number) : null)
        }
      >
        {options.map((option) => (
          <Option key={option.value} value={String(option.value)}>
            {option.label}
          </Option>
        ))}
      </Dropdown>
    </FieldShell>
  );
}
