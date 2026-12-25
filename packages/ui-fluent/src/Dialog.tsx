import { useEffect, useRef } from 'react';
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
import { findFirstField } from '@eavfw/core/kit';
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
  drawer: {
    inset: '0 0 0 auto',
    boxSizing: 'border-box',
    width: metrics.dialogDrawer,
    maxWidth: metrics.dialogDrawer,
    height: '100%',
    maxHeight: '100%',
    margin: 0,
    borderRadius: 0,
    ':has([aria-current="step"])': {
      width: metrics.dialogDrawerWithSteps,
      maxWidth: metrics.dialogDrawerWithSteps,
    },
  },
  drawerBody: { height: '100%', maxHeight: '100%', gridTemplateRows: 'auto 1fr auto' },
  title: { overflowWrap: 'anywhere' },
  footer: { gridColumn: '1 / -1' },
});

/** Focus must stay inside, or Escape no longer reaches the dialog. */
const keepFocus = (event: MouseEvent) => event.preventDefault();

export function Dialog(props: DialogProps) {
  const { isOpen, onClose, title, size, closesOnClickOutside, footer, texts, children } = props;
  const styles = useStyles();
  const isDrawer = props.placement === 'end';
  const surface = useRef<HTMLDivElement>(null);
  // After Fluent has put the focus on the X.
  useEffect(() => {
    if (isOpen && surface.current) findFirstField(surface.current)?.focus();
  }, [isOpen]);
  return (
    <FluentDialog
      open={isOpen}
      modalType={closesOnClickOutside ? 'modal' : 'alert'}
      onOpenChange={(_, data) => !data.open && onClose()}
    >
      <DialogSurface
        ref={surface}
        role={props.isAlert ? 'alertdialog' : 'dialog'}
        className={mergeClasses(
          styles.surface,
          size === 'large' && styles.large,
          isDrawer && styles.drawer,
        )}
        backdrop={{ onMouseDown: keepFocus }}
      >
        <FocusReturn />
        <DialogBody className={isDrawer ? styles.drawerBody : undefined}>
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
