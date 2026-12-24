import type { EntityDefinition } from '@eavfw/manifest';

import { useEav } from '../EavProvider';
import { localize } from '../model/EntityModel';

export interface FormChoiceProps {
  entity: EntityDefinition;
  formNames: string[];
  onChoose: (formName: string) => void;
  onClose: () => void;
}

/** Which of its forms a new record is made with. */
export function FormChoice({ entity, formNames, onChoose, onClose }: FormChoiceProps) {
  const { kit, model, texts } = useEav();
  const getTitle = (formName: string) => {
    const form = entity.forms?.[formName];
    return localize(form, 'title', model.locale) ?? localize(form, 'name', model.locale);
  };
  return (
    <kit.Dialog
      isOpen
      onClose={onClose}
      title={texts.fields.chooseForm}
      size="small"
      isAlert={false}
      footer={<kit.Button onClick={onClose}>{texts.dialog.discard}</kit.Button>}
      texts={{ close: texts.close }}
    >
      <kit.Stack direction="column" align="start">
        {formNames.map((formName) => (
          <kit.Button key={formName} onClick={() => onChoose(formName)}>
            {getTitle(formName) ?? formName}
          </kit.Button>
        ))}
      </kit.Stack>
    </kit.Dialog>
  );
}
