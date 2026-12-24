import { useState } from 'react';

import { useEav } from '../EavProvider';
import { toNumberText } from '../model/numberText';
import type { FieldControlProps } from './fieldControlProps';
import { fromPercentText, toPercentText } from './percent';

export function NumberControl({ field, state, shared }: FieldControlProps<number | string>) {
  const { kit, model } = useEav();
  const { value } = shared;
  const stored = typeof value === 'number' ? toNumberText(value, model.locale) : null;
  return (
    <kit.NumberField
      {...shared}
      value={state.typed[field.logicalName] ?? stored}
      integer={field.kind === 'integer'}
    />
  );
}

/** Shows a share of 1 in percent. */
export function PercentControl({ shared }: FieldControlProps<number | string>) {
  const { kit, model } = useEav();
  const { value, onChange } = shared;
  const [typed, setTyped] = useState('');
  const stored = typeof value === 'number' ? toPercentText(value, model.locale) : value;
  const isTyped = typed !== '' && fromPercentText(typed, model.locale) === value;
  return (
    <kit.NumberField
      {...shared}
      value={isTyped ? typed : stored}
      onChange={(text) => {
        setTyped(text ?? '');
        onChange(fromPercentText(text ?? '', model.locale));
      }}
      integer={false}
      suffix="%"
    />
  );
}
