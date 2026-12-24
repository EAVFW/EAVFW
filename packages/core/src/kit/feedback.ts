import type { ReactNode } from 'react';

/** In a live region, so it is read out when it appears. */
export interface MessageProps {
  intent: 'info' | 'success' | 'warning' | 'error';
  title: string;
  /** Null when the message must stay. */
  close: { label: string; onClose: () => void } | null;
  children?: ReactNode;
}

/** Takes no space, active or not, so nothing jumps. Core decides how long it shows. */
export interface ProgressProps {
  label: string;
  isActive: boolean;
}

/** Has the role `status` or `progressbar`. */
export interface LoadingProps {
  label: string;
  /** A Table shows its own loading. */
  shape: 'form' | 'inline';
}

/** Modal. Traps focus, returns it on close. Escape always calls `onClose`, and so does the X. */
export interface DialogProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  size: 'small' | 'large';
  /** An alert demands an answer. */
  isAlert: boolean;
  /** Off unless nothing can be lost. */
  closesOnClickOutside?: boolean;
  /** Buttons, main action first. */
  footer: ReactNode;
  /** Null for no X. The main action then has focus from the start. */
  texts: { close: string | null };
  children?: ReactNode;
}

export interface ButtonProps {
  children: ReactNode;
  onClick: () => void;
  intent?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
  /** Does not run while busy, and says so with `aria-busy`. */
  busy?: boolean;
}
