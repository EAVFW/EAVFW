import { useId, useLayoutEffect, useRef } from 'react';
import { findFirstField } from '@eavfw/core/kit';
import type {
  ButtonProps,
  DialogProps,
  LoadingProps,
  MessageProps,
  ProgressProps,
  ToastsProps,
} from '@eavfw/core/kit';

export function Message({ intent, title, close, children }: MessageProps) {
  const isUrgent = intent === 'error' || intent === 'warning';
  return (
    <div role={isUrgent ? 'alert' : 'status'} data-intent={intent}>
      <strong>{title}</strong>
      {children && <div>{children}</div>}
      {close && (
        <button type="button" onClick={close.onClose}>
          {close.label}
        </button>
      )}
    </div>
  );
}

export function Toasts({ items, closeLabel, onClose }: ToastsProps) {
  return (
    <div
      data-region="toasts"
      aria-live="polite"
      style={{ position: 'fixed', right: 8, bottom: 8, zIndex: 1 }}
    >
      {items.map(({ key, intent, title, text }) => (
        <Message
          key={key}
          intent={intent}
          title={title}
          close={{ label: closeLabel, onClose: () => onClose(key) }}
        >
          {text}
        </Message>
      ))}
    </div>
  );
}

export function Progress({ label, isActive }: ProgressProps) {
  if (!isActive) return null;
  return <div data-region="progress" role="progressbar" aria-label={label} style={{ height: 4 }} />;
}

export function Loading({ label, shape }: LoadingProps) {
  return (
    <div role="status" data-shape={shape}>
      {label}
    </div>
  );
}

export function Button({ children, onClick, intent = 'secondary', disabled, busy }: ButtonProps) {
  return (
    <button
      type="button"
      data-intent={intent}
      disabled={disabled || busy}
      aria-busy={busy}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

const endStyle = {
  boxSizing: 'border-box',
  margin: '0 0 0 auto',
  height: '100%',
  maxHeight: '100%',
} as const;

export function Dialog({ isOpen, ...props }: DialogProps) {
  return isOpen ? <OpenDialog {...props} /> : null;
}

/** The browser's own modal: it traps focus and gives it back on `close()`. */
function OpenDialog({
  onClose,
  title,
  size,
  placement = 'center',
  isAlert,
  closesOnClickOutside,
  footer,
  texts,
  children,
}: Omit<DialogProps, 'isOpen'>) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useLayoutEffect(() => {
    const element = dialog.current;
    element?.showModal();
    if (element) findFirstField(element)?.focus();
    return () => element?.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      role={isAlert ? 'alertdialog' : 'dialog'}
      aria-labelledby={titleId}
      style={{
        width: size === 'large' ? 800 : 400,
        padding: 0,
        ...(placement === 'end' && endStyle),
      }}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key !== 'Escape') return;
        event.preventDefault();
        onClose();
      }}
      // Focus must stay inside, or the browser closes the dialog itself on Escape.
      onMouseDown={(event) => event.target === event.currentTarget && event.preventDefault()}
      onClick={(event) => {
        if (closesOnClickOutside && event.target === event.currentTarget) onClose();
      }}
    >
      <div style={{ padding: 16 }}>
        <h2 id={titleId}>{title}</h2>
        {children}
        <div>{footer}</div>
        {texts.close && (
          <button type="button" onClick={onClose}>
            {texts.close}
          </button>
        )}
      </div>
    </dialog>
  );
}
