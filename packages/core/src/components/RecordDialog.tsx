import { useEffect, useRef, useState } from 'react';

import { useRecordForm } from '../data/useRecordForm';
import type { Values } from '../data/values';
import { useEav } from '../EavProvider';
import type { DialogProps } from '../kit';
import { CurrentRecordContext, toCurrentRecord } from '../hooks/useCurrentRecord';
import { FormContent } from './FormContent';
import { FormTabs } from './FormTabs';
import { GapMessage } from './GapMessage';
import { UnsavedDialog } from './UnsavedDialog';
import { useFormTabs } from './useFormTabs';

export interface RecordDialogProps {
  entityName: string;
  /** Leave out to use the first form. */
  formName?: string;
  /** What was filled in the last time, when it is not saved yet. */
  defaults?: Values;
  /** See `RecordFormOptions`. */
  knownLookup?: string;
  /** With the values of a record that is filled in but not saved. */
  onDone: (values: Values) => void;
  onClose: () => void;
  /** See `DialogProps`. */
  placement?: DialogProps['placement'];
}

/** Fill in a new record without leaving the page. Only the cancel button drops it unasked. */
export function RecordDialog(props: RecordDialogProps) {
  const { entityName, formName, defaults, knownLookup, onDone, onClose, placement } = props;
  const { kit, model, texts } = useEav();
  const entity = model.get(entityName);
  const state = useRecordForm({ entityName, formName, defaults, knownLookup, isDraft: true });
  const tabs = useFormTabs(state);
  const hasStrip = state.tabs.length > 1;
  const { buttons } = state.form;
  const [isAsking, setIsAsking] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const isOpen = useRef(false);
  useEffect(() => {
    isOpen.current = true;
    return () => {
      isOpen.current = false;
    };
  }, []);
  const done = async () => {
    setIsAsking(false);
    if (isChecking) return;
    setIsChecking(true);
    try {
      const isWrong = await state.checkAll();
      if (isOpen.current && !isWrong) onDone(state.getNewRecord());
    } finally {
      setIsChecking(false);
    }
  };
  return (
    <>
      <kit.Dialog
        isOpen
        onClose={() => (state.isDirty ? setIsAsking(true) : onClose())}
        title={texts.newRecord(model.title(entity))}
        size="large"
        placement={placement}
        isAlert={false}
        footer={
          <kit.Stack direction="row" align="end">
            <kit.Button intent="primary" busy={isChecking} onClick={() => void done()}>
              {buttons.save ?? texts.dialog.save}
            </kit.Button>
            <kit.Button onClick={onClose}>{buttons.cancel ?? texts.dialog.discard}</kit.Button>
          </kit.Stack>
        }
        texts={{ close: texts.close }}
      >
        <GapMessage entityName={entity.logicalName} part="forms" name={state.form.name} />
        {state.errors.general.length > 0 && (
          <kit.Message intent="error" title={texts.notSaved} close={null}>
            {state.errors.general.join(' ')}
          </kit.Message>
        )}
        {hasStrip && <FormTabs label={model.title(entity)} state={tabs} />}
        <CurrentRecordContext.Provider value={toCurrentRecord(model, state)}>
          <FormContent state={state} tabs={tabs} recordId={null} hasStrip={hasStrip} />
        </CurrentRecordContext.Provider>
      </kit.Dialog>
      <UnsavedDialog
        isOpen={isAsking}
        isSaving={false}
        onSave={() => void done()}
        onLeave={onClose}
        onStay={() => setIsAsking(false)}
      />
    </>
  );
}
