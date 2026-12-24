import { useState } from 'react';

import type { Values } from '../data/values';
import { useEav } from '../EavProvider';
import type { FieldControlProps } from './fieldControlProps';
import { getLabelId, NamedSection, Parts } from './GroupControl';

/** Any number of the same fields, with a way to add and remove. */
export function ListControl({ field, state, shared }: FieldControlProps<Values[]>) {
  const { kit, texts } = useEav();
  const { value, onChange, readOnly } = shared;
  const items = value ?? [];
  const keys = useItemKeys(items.length);
  const add = () => {
    keys.add();
    onChange([...items, {}]);
  };
  const remove = (at: number) => {
    // The focus is on what goes away.
    focusLastButton(getLabelId(shared.id));
    keys.remove(at);
    onChange(items.filter((_, other) => other !== at));
  };
  const change = (at: number, values: Values) =>
    onChange(items.map((item, other) => (other === at ? values : item)));
  return (
    <NamedSection field={shared}>
      {items.map((values, at) => {
        const path = `${field.logicalName}/${at}`;
        const part = { path, values, onChange: (next: Values) => change(at, next) };
        return (
          <kit.Section
            key={keys.all[at]}
            title={texts.itemOf(field.label, at + 1)}
            toolbar={null}
            fillsHeight={false}
          >
            <Parts field={field} state={state} part={part} />
            {!readOnly && <RowButton label={texts.remove} onClick={() => remove(at)} />}
          </kit.Section>
        );
      })}
      {!readOnly && <RowButton label={texts.add} onClick={add} />}
    </NamedSection>
  );
}

/** As wide as its text, also where fields take all of the width. */
function RowButton({ label, onClick }: { label: string; onClick: () => void }) {
  const { kit } = useEav();
  return (
    <kit.Stack direction="row" align="start">
      <kit.Button onClick={onClick}>{label}</kit.Button>
    </kit.Stack>
  );
}

function focusLastButton(labelId: string) {
  const section = document.querySelector(`[aria-labelledby="${labelId}"]`);
  [...(section?.querySelectorAll('button') ?? [])].at(-1)?.focus();
}

/** Items have no id, and what is typed must stay in its item when one above it goes away. */
function useItemKeys(count: number) {
  const [{ keys, next }, setState] = useState({ keys: [] as number[], next: 1 });
  // Those that were not added here are below zero.
  const all = Array.from({ length: count }, (_, at) => keys[at] ?? -1 - at);
  return {
    all,
    add: () => setState({ keys: [...all, next], next: next + 1 }),
    remove: (at: number) => setState({ keys: all.filter((_, other) => other !== at), next }),
  };
}
