import type { EntityDefinition } from '@eavfw/manifest';

import { useEav } from '../EavProvider';
import { getMainForms } from '../model/formModel';

export interface FormPickerProps {
  entity: EntityDefinition;
  /** Null when the entity has no form of its own. */
  formName: string | null;
  onSelect: (formName: string) => void;
}

/** Shows the record in another form. Nothing when there is only one. */
export function FormPicker({ entity, formName, onSelect }: FormPickerProps) {
  const { kit, model, texts } = useEav();
  const forms = getMainForms(model, entity);
  if (!formName || forms.length < 2) return null;
  return (
    <kit.Picker
      label={texts.form}
      isLabelHidden={false}
      options={forms}
      selectedKey={formName}
      onSelect={onSelect}
    />
  );
}
