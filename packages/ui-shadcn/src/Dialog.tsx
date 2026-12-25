import { useId, useRef, useState } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { findFirstField } from '@eavfw/core/kit';
import type { DialogProps } from '@eavfw/core/kit';

import { cn } from './cn';
import { KitContainerProvider, useKitContainer } from './KitRoot';
import { IconButton } from './ui/button';

/** Not centred with a transform: that would move and clip the pop-ups inside it. */
export function Dialog(props: DialogProps) {
  const { isOpen, onClose, title, size, isAlert, footer, texts, children } = props;
  const container = useKitContainer();
  const [box, setBox] = useState<HTMLElement | null>(null);
  const opener = useRef<Element | null>(null);
  const isDrawer = props.placement === 'end';
  const bodyId = useId();
  return (
    <DialogPrimitive.Root
      open={isOpen && container !== null}
      onOpenChange={(open) => !open && onClose()}
    >
      <DialogPrimitive.Portal container={container}>
        <DialogPrimitive.Overlay
          className={cn(
            'fixed inset-0 z-50 flex items-center justify-center bg-overlay/50 p-4',
            isDrawer && 'justify-end p-0',
          )}
        >
          <DialogPrimitive.Content
            ref={setBox}
            role={isAlert ? 'alertdialog' : 'dialog'}
            aria-describedby={isAlert ? bodyId : undefined}
            onOpenAutoFocus={(event) => {
              opener.current = document.activeElement;
              const { currentTarget: content } = event;
              if (!(content instanceof HTMLElement)) return;
              // Not on the main button of an alert: Enter must not answer by accident.
              const start = findFirstField(content) ?? (isAlert && texts.close ? content : null);
              if (!start) return;
              event.preventDefault();
              start.focus();
            }}
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              if (opener.current instanceof HTMLElement) opener.current.focus();
            }}
            onInteractOutside={(event) => !props.closesOnClickOutside && event.preventDefault()}
            className={cn(
              'relative flex max-h-full w-full flex-col rounded-lg border border-border bg-background text-foreground shadow-lg outline-none',
              size === 'large' ? 'max-w-3xl' : 'max-w-md',
              isDrawer && 'h-full max-w-xl rounded-none',
            )}
          >
            <KitContainerProvider value={box}>
              <DialogPrimitive.Title className="m-0 px-6 pb-4 pr-14 pt-5 text-lg font-semibold leading-tight">
                {title}
              </DialogPrimitive.Title>
              <div
                id={bodyId}
                className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 pb-6 text-sm"
              >
                {children}
              </div>
              {footer && <div className="border-t border-border px-6 py-4">{footer}</div>}
              {texts.close && (
                <DialogPrimitive.Close asChild>
                  <IconButton label={texts.close} className="absolute right-4 top-4">
                    <X aria-hidden className="h-4 w-4" />
                  </IconButton>
                </DialogPrimitive.Close>
              )}
            </KitContainerProvider>
          </DialogPrimitive.Content>
        </DialogPrimitive.Overlay>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
