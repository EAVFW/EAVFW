import { useState } from 'react';
import type { ReactNode } from 'react';

import { useEav } from '../EavProvider';

export interface DialogAction {
  label: string;
  /** While its promise runs, the button is busy and the dialog stays. Close it yourself. */
  onRun: () => unknown;
  isDisabled?: boolean;
}

export interface ActionDialogProps {
  title: string;
  /** Leave out for one that is only read. */
  action?: DialogAction;
  onClose: () => void;
  /** Leave out for "Cancel". */
  cancelLabel?: string;
  /** Leave out for `large`. */
  size?: 'small' | 'large';
  /** For work that goes on without the dialog. */
  canCloseWhileBusy?: boolean;
  children: ReactNode;
}

/**
 * Something to fill in or look at, with one button that does it. Draw it for as long as it is open.
 *
 * @example
 * ```tsx
 * {isOpen && (
 *   <ActionDialog
 *     title="Import"
 *     action={{ label: 'Start', onRun: () => importFile().then(close) }}
 *     onClose={close}
 *   >
 *     <FilePicker />
 *   </ActionDialog>
 * )}
 * ```
 */
export function ActionDialog(props: ActionDialogProps) {
  const { title, action, onClose, size = 'large', canCloseWhileBusy = false, children } = props;
  const { kit, texts } = useEav();
  const [isBusy, setIsBusy] = useState(false);
  const isLocked = isBusy && !canCloseWhileBusy;
  const run = async () => {
    setIsBusy(true);
    try {
      await action?.onRun();
    } finally {
      setIsBusy(false);
    }
  };
  const close = () => {
    if (!isLocked) onClose();
  };
  return (
    <kit.Dialog
      isOpen
      onClose={close}
      title={title}
      size={size}
      isAlert={false}
      footer={
        <kit.Stack direction="row" align="end">
          {action && (
            <kit.Button
              intent="primary"
              busy={isBusy}
              disabled={action.isDisabled}
              onClick={() => void run()}
            >
              {action.label}
            </kit.Button>
          )}
          <kit.Button disabled={isLocked} onClick={close}>
            {props.cancelLabel ?? texts.cancel}
          </kit.Button>
        </kit.Stack>
      }
      texts={{ close: texts.close }}
    >
      {children}
    </kit.Dialog>
  );
}
