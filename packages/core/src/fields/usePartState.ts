import { useState } from 'react';

import { editField } from '../data/formEdits';
import { NO_VALUES } from '../data/objects';
import type { RecordFormState } from '../data/useRecordForm';
import type { Values } from '../data/values';
import { useEav } from '../EavProvider';

export interface PartOptions {
  /** What the fields are inside of: the name of a group, or that and a place in a list. */
  path: string;
  values: Values;
  onChange: (values: Values) => void;
}

/** The state of a form for the fields inside one of its fields. They can have more inside them. */
export function usePartState(state: RecordFormState, options: PartOptions): RecordFormState {
  const { path, values, onChange } = options;
  const { model } = useEav();
  const [typed, setTyped] = useState<Record<string, string>>({});
  const prefix = `${path}/`;
  const errors = Object.entries(state.errors.fields)
    .filter(([name]) => name.startsWith(prefix))
    .map(([name, texts]) => [name.slice(prefix.length), texts]);
  return {
    ...state,
    values,
    typed,
    errors: { ...state.errors, fields: Object.fromEntries(errors) },
    setValue: (part, value) => {
      const next = editField({ changes: values, typed }, NO_VALUES, part, value, model.locale);
      setTyped(next.typed);
      onChange(next.changes);
    },
    setFocus: (part, hasFocus) =>
      state.setFocus({ ...part, logicalName: prefix + part.logicalName }, hasFocus),
  };
}
