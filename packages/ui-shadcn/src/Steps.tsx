import { Check } from 'lucide-react';
import type { StepsProps } from '@eavfw/core/kit';

import { cn, insetFocusRing } from './cn';
import { UiButton } from './ui/button';

export function Steps(props: StepsProps) {
  const { label, items, currentKey, onSelect, doneLabel, children } = props;
  return (
    <>
      <ol aria-label={label} className="m-0 flex list-none flex-wrap gap-1 p-0">
        {items.map((step) => (
          <li key={step.key} className="min-w-0">
            <UiButton
              variant="ghost"
              aria-current={step.key === currentKey ? 'step' : undefined}
              disabled={step.isDisabled}
              onClick={() => onSelect(step.key)}
              className={cn(
                'h-auto min-h-9 max-w-full whitespace-normal break-words py-1.5 aria-[current=step]:bg-accent',
                insetFocusRing,
                'focus-visible:ring-offset-0',
              )}
            >
              {step.isDone && <Check aria-hidden className="h-4 w-4 shrink-0" />}
              <span className="min-w-0">{step.title}</span>
              {step.isDone && <span className="sr-only">{doneLabel}</span>}
            </UiButton>
          </li>
        ))}
      </ol>
      {children}
    </>
  );
}
