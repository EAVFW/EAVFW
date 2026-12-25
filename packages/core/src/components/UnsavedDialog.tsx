import { useEav } from '../EavProvider';

export interface UnsavedDialogProps {
  isOpen: boolean;
  isSaving: boolean;
  onSave: () => void;
  onLeave: () => void;
  onStay: () => void;
}

/** Asks what to do with changes that are not saved. Escape and a click outside mean to stay. */
export function UnsavedDialog(props: UnsavedDialogProps) {
  const { isOpen, isSaving, onSave, onLeave, onStay } = props;
  const { kit, texts } = useEav();
  return (
    <kit.Dialog
      isOpen={isOpen}
      onClose={onStay}
      title={texts.leaveTitle}
      size="small"
      isAlert
      closesOnClickOutside
      footer={
        <kit.Stack direction="row" align="end">
          <kit.Button intent="primary" busy={isSaving} onClick={onSave}>
            {texts.saveAndContinue}
          </kit.Button>
          <kit.Button disabled={isSaving} onClick={onLeave}>
            {texts.leave}
          </kit.Button>
          <kit.Button disabled={isSaving} onClick={onStay}>
            {texts.stay}
          </kit.Button>
        </kit.Stack>
      }
      texts={{ close: null }}
    >
      {texts.leaveText}
    </kit.Dialog>
  );
}
