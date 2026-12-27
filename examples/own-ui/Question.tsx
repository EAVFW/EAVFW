import { useEffect, useId, useRef } from 'react';
import type { ReactNode } from 'react';

interface QuestionProps {
  title: string;
  text: string;
  /** Escape. */
  onCancel: () => void;
  /** The buttons. The first gets the focus. */
  children: ReactNode;
}

/** Must be answered first. The browser keeps the focus in it, and gives it back afterwards. */
export function Question({ title, text, onCancel, children }: QuestionProps) {
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const { current } = dialog;
    current?.showModal();
    return () => current?.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      role="alertdialog"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onCancel();
      }}
    >
      <h2 id={titleId}>{title}</h2>
      <p>{text}</p>
      {children}
    </dialog>
  );
}
