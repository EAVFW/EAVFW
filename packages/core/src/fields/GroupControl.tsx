import type { ReactNode } from 'react';

import { RecordField } from '../components/RecordField';
import { NO_VALUES } from '../data/objects';
import type { Values } from '../data/values';
import { useEav } from '../EavProvider';
import type { FieldProps } from '../kit';
import type { FieldControlProps } from './fieldControlProps';
import { usePartState } from './usePartState';
import type { PartOptions } from './usePartState';

/** The fields inside a field, below its name. */
export function GroupControl({ field, state, shared }: FieldControlProps<Values>) {
  const { value, onChange } = shared;
  const part = { path: field.logicalName, values: value ?? NO_VALUES, onChange };
  return (
    <NamedSection field={shared}>
      <Parts field={field} state={state} part={part} />
    </NamedSection>
  );
}

export function NamedSection({ field, children }: { field: AnyFieldProps; children: ReactNode }) {
  const { kit } = useEav();
  return (
    <kit.FieldFrame {...field}>
      <kit.Section
        title={null}
        labelledBy={getLabelId(field.id)}
        toolbar={null}
        fillsHeight={false}
      >
        {children}
      </kit.Section>
    </kit.FieldFrame>
  );
}

type AnyFieldProps = Omit<FieldProps<unknown>, 'value' | 'onChange'>;

export const getLabelId = (id: string): string => `${id}-label`;

export interface PartsProps extends Pick<FieldControlProps<unknown>, 'field' | 'state'> {
  part: PartOptions;
}

export function Parts({ field, state, part }: PartsProps) {
  const own = usePartState(state, part);
  return (
    <>
      {field.parts?.map((one) => (
        <RecordField key={one.key} field={one} state={own} />
      ))}
    </>
  );
}
