import { useRecordForm } from '../data/useRecordForm';
import type { Values } from '../data/saveRecord';
import { useEav } from '../EavProvider';
import { getDialogFormName } from '../model/formModel';
import { FormContent } from './FormContent';
import { FormTabs } from './FormTabs';
import { useFormTabs } from './useFormTabs';

export interface RecordDialogProps {
  entityName: string;
  /** With the values of a record that is filled in but not saved. */
  onDone: (values: Values) => void;
  onClose: () => void;
}

/** Fill in a new record without leaving the page. */
export function RecordDialog({ entityName, onDone, onClose }: RecordDialogProps) {
  const { kit, model, texts } = useEav();
  const entity = model.get(entityName);
  const state = useRecordForm({
    entityName,
    formName: getDialogFormName(entity),
    isDraft: true,
  });
  const tabs = useFormTabs(state);
  const { buttons } = state.form;
  const done = () => {
    if (!state.check()) onDone(state.getNewRecord());
  };
  return (
    <kit.Dialog
      isOpen
      onClose={onClose}
      title={texts.newRecord(model.title(entity))}
      size="large"
      isAlert={false}
      footer={
        <kit.Stack direction="row" align="end">
          <kit.Button intent="primary" onClick={done}>
            {buttons.save ?? texts.dialog.save}
          </kit.Button>
          <kit.Button onClick={onClose}>{buttons.cancel ?? texts.dialog.discard}</kit.Button>
        </kit.Stack>
      }
      texts={{ close: texts.close }}
    >
      {state.tabs.length > 1 && <FormTabs label={model.title(entity)} state={tabs} />}
      <FormContent state={state} tabs={tabs} recordId={null} />
    </kit.Dialog>
  );
}
