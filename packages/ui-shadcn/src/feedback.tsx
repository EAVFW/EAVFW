import { CircleAlert, CircleCheck, Info, LoaderCircle, TriangleAlert, X } from 'lucide-react';
import type { ButtonProps, LoadingProps, MessageProps, ProgressProps } from '@eavfw/core/kit';

import { cn } from './cn';
import { IconButton, UiButton } from './ui/button';

const VARIANT = { primary: 'default', secondary: 'outline', danger: 'danger' } as const;

export function Button({ children, onClick, intent = 'secondary', disabled, busy }: ButtonProps) {
  return (
    <UiButton
      variant={VARIANT[intent]}
      className="h-auto min-h-9 max-w-full whitespace-normal break-words py-1.5"
      onClick={onClick}
      disabled={disabled || busy}
      aria-busy={busy}
    >
      {busy && <LoaderCircle aria-hidden className="h-4 w-4 motion-safe:animate-spin" />}
      {children}
    </UiButton>
  );
}

const MESSAGE = {
  info: { icon: Info, color: 'text-muted-foreground' },
  success: { icon: CircleCheck, color: 'text-success' },
  warning: { icon: TriangleAlert, color: 'text-warning' },
  error: { icon: CircleAlert, color: 'text-destructive' },
} as const;

export function Message({ intent, title, close, children }: MessageProps) {
  const { icon: Drawing, color } = MESSAGE[intent];
  const isUrgent = intent === 'error' || intent === 'warning';
  return (
    <div
      role={isUrgent ? 'alert' : 'status'}
      className="flex items-start gap-3 rounded-lg border border-border bg-card py-2 pl-4 pr-2 text-sm"
    >
      <Drawing aria-hidden className={cn('mt-1.5 h-4 w-4 shrink-0', color)} />
      <div className="min-w-0 flex-1 break-words py-1">
        <p className="m-0 font-medium">{title}</p>
        {children && <div className="text-muted-foreground">{children}</div>}
      </div>
      {close && (
        <IconButton label={close.label} onClick={close.onClose}>
          <X aria-hidden className="h-4 w-4" />
        </IconButton>
      )}
    </div>
  );
}

export function Progress({ label, isActive }: ProgressProps) {
  if (!isActive) return null;
  return (
    <div
      data-region="progress"
      role="progressbar"
      aria-label={label}
      className="h-0.5 overflow-hidden bg-primary/20"
    >
      <div className="h-full w-full bg-primary motion-safe:w-1/3 motion-safe:animate-progress" />
    </div>
  );
}

export function Loading({ label, shape }: LoadingProps) {
  if (shape === 'inline') {
    return (
      <div role="status" className="flex items-center gap-2 py-2 text-sm text-muted-foreground">
        <LoaderCircle aria-hidden className="h-4 w-4 motion-safe:animate-spin" />
        {label}
      </div>
    );
  }
  return (
    <div role="status" className="space-y-6 rounded-lg border border-border bg-card p-5">
      <span className="sr-only">{label}</span>
      {['a', 'b', 'c', 'd'].map((key) => (
        <div key={key} className="max-w-2xl space-y-2">
          <Bone className="h-3.5 w-28" />
          <Bone className="h-9" />
        </div>
      ))}
    </div>
  );
}

/** Stands where something will be. */
export function Bone({ className }: { className: string }) {
  return (
    <div aria-hidden className={cn('rounded-md bg-muted motion-safe:animate-pulse', className)} />
  );
}
