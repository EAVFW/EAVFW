import { useEav } from '../EavProvider';

export interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  text: string;
  confirmLabel: string;
  /** Leave out for something that cannot be undone. */
  intent?: 'primary' | 'danger';
  onConfirm: () => void;
  onCancel: () => void;
}

/** A question to say yes or no to. */
export function ConfirmDialog(props: ConfirmDialogProps) {
  const { kit, texts } = useEav();
  return (
    <kit.Dialog
      isOpen={props.isOpen}
      onClose={props.onCancel}
      title={props.title}
      size="small"
      isAlert
      footer={
        <kit.Stack direction="row" align="end">
          <kit.Button intent={props.intent ?? 'danger'} onClick={props.onConfirm}>
            {props.confirmLabel}
          </kit.Button>
          <kit.Button onClick={props.onCancel}>{texts.cancel}</kit.Button>
        </kit.Stack>
      }
      texts={{ close: texts.close }}
    >
      {props.text}
    </kit.Dialog>
  );
}
