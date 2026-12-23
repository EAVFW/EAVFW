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
  surface: { maxWidth: metrics.dialogSmall },
  large: { width: metrics.dialogLarge, maxWidth: metrics.dialogLarge },
  title: { overflowWrap: 'anywhere' },
  footer: { gridColumn: '1 / -1' },
});

export function Dialog(props: DialogProps) {
  const { isOpen, onClose, title, size, isAlert, footer, texts, children } = props;
  const styles = useStyles();
  return (
    <FluentDialog
      open={isOpen}
      modalType={isAlert ? 'alert' : 'modal'}
      onOpenChange={(_, data) => !data.open && onClose()}
    >
      <DialogSurface className={mergeClasses(styles.surface, size === 'large' && styles.large)}>
        <FocusReturn />
        <DialogBody>
          <DialogTitle
            className={styles.title}
            action={<CloseButton label={texts.close} onClick={onClose} />}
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
