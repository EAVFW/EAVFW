import type { LookupFieldProps, UiKit } from '@eavfw/core/kit';

import type { Recorder } from '../types';
import { Keep, makeField } from './shared';

const AUTHORS = ['Anna Holm', 'Bent Krogh', 'Clara Winther', 'Dorte Friis'].map((label, index) => ({
  id: String(index + 1),
  label,
}));

const nameOf = (id: string | null | undefined) =>
  AUTHORS.find((author) => author.id === id)?.label ?? '';

/** Searches, opens and chooses on its own, and notes every call. */
export function makeLookup(
  kit: UiKit,
  record: Recorder,
  props: Partial<LookupFieldProps> & Pick<LookupFieldProps, 'id' | 'label'>,
) {
  const initial = {
    value: props.value ?? null,
    selectedLabel: props.selectedLabel ?? nameOf(props.value),
    isOpen: props.isOpen ?? false,
    search: null as string | null,
  };
  return (
    <Keep initial={initial}>
      {(state, setState) => {
        const found = AUTHORS.filter(({ label }) =>
          label.toLowerCase().includes((state.search ?? '').toLowerCase()),
        );
        return (
          <kit.LookupField
            {...makeField<string>(props.id, props.label, null, record('onChange'))}
            isLoading={false}
            texts={{
              search: 'Søg i forfattere',
              clear: 'Ryd',
              empty: 'Ingen fundet',
              loading: 'Henter',
              choose: 'Vælg',
              create: 'Opret',
            }}
            onCreate={() => {
              record('onCreate')();
              setState({ ...state, isOpen: false });
            }}
            {...props}
            {...state}
            options={props.options ?? found}
            onOpenChange={(isOpen) => {
              record('onOpenChange')(isOpen);
              setState({ ...state, isOpen, search: null });
            }}
            onFocusChange={record('onFocusChange')}
            onLeave={() => {
              record('onLeave')();
              setState({ ...state, isOpen: false, search: null });
            }}
            onSearch={(search) => {
              record('onSearch')(search);
              setState({ ...state, isOpen: true, search });
            }}
            onSelect={(option) => {
              record('onSelect')(option);
              setState({
                value: option?.id ?? null,
                selectedLabel: option?.label ?? '',
                isOpen: false,
                search: null,
              });
            }}
          />
        );
      }}
    </Keep>
  );
}
