import { useEav } from '../EavProvider';
import type { FormTabsState } from './useFormTabs';

export interface FormTabsProps {
  label: string;
  state: FormTabsState;
  onSelect?: (key: string) => void;
}

/** The strip. `FormContent` draws the panel. */
export function FormTabs({ label, state, onSelect }: FormTabsProps) {
  const { kit } = useEav();
  if (!state.selected) return null;
  return (
    <kit.Tabs
      idBase={state.idBase}
      label={label}
      items={state.items}
      selectedKey={state.selected.key}
      onSelect={(key) => {
        state.select(key);
        onSelect?.(key);
      }}
    />
  );
}
