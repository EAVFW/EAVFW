import type { MouseEvent } from 'react';
import {
  Dialog as FluentDialog,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
  makeStyles,
  mergeClasses,
} from '@fluentui/react-components';
import type { DialogProps } from '@eavfw/core/kit';

import { CloseButton } from './CloseButton';
import { metrics } from './metrics';
import { FocusReturn } from './shared';

const useStyles = makeStyles({
  surface: {
    width: 'max-content',
    minWidth: metrics.dialogSmall,
    maxWidth: metrics.dialogSmallMax,
  },
  large: { width: metrics.dialogLarge, maxWidth: metrics.dialogLarge },
  title: { overflowWrap: 'anywhere' },
  footer: { gridColumn: '1 / -1' },
});

/** Focus must stay inside, or Escape no longer reaches the dialog. */
const keepFocus = (event: MouseEvent) => event.preventDefault();

export function Dialog(props: DialogProps) {
  const { isOpen, onClose, title, size, closesOnClickOutside, footer, texts, children } = props;
  const styles = useStyles();
  return (
    <FluentDialog
      open={isOpen}
      modalType={closesOnClickOutside ? 'modal' : 'alert'}
      onOpenChange={(_, data) => !data.open && onClose()}
    >
      <DialogSurface
        role={props.isAlert ? 'alertdialog' : 'dialog'}
        className={mergeClasses(styles.surface, size === 'large' && styles.large)}
        backdrop={{ onMouseDown: keepFocus }}
      >
        <FocusReturn />
        <DialogBody>
          <DialogTitle
            className={styles.title}
            action={texts.close ? <CloseButton label={texts.close} onClick={onClose} /> : null}
          >
            {title}
          </DialogTitle>
          <DialogContent>{children}</DialogContent>
          <div className={styles.footer}>{footer}</div>
        </DialogBody>
      </DialogSurface>
    </FluentDialog>
  );
}
