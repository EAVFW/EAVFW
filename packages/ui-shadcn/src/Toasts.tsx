import type { ToastsProps } from '@eavfw/core/kit';

import { Message } from './feedback';

export function Toasts({ items, closeLabel, onClose }: ToastsProps) {
  return (
    <div
      data-region="toasts"
      aria-live="polite"
      className="pointer-events-auto fixed bottom-4 right-4 z-[60] flex w-[min(24rem,calc(100%-2rem))] flex-col gap-2"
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
