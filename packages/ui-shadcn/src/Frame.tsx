import type { FrameProps } from '@eavfw/core/kit';

import { cn } from './cn';

export function Frame(props: FrameProps) {
  const isNarrow = props.size === 'narrow';
  const inset = isNarrow ? 'px-3' : 'px-6';
  return (
    <div className="flex h-full flex-col">
      {props.topBar}
      <div className="relative flex min-h-0 flex-1">
        {props.navigation}
        <main className="flex min-w-0 flex-1 flex-col">
          {props.commands && (
            <div className={cn('border-b border-border bg-card py-1.5', inset)}>
              {props.commands}
            </div>
          )}
          <div
            data-region="messages"
            className={cn(
              'max-h-[40%] shrink-0 space-y-2 overflow-y-auto py-3 empty:hidden',
              inset,
            )}
          >
            {props.messages}
          </div>
          <div className="relative min-h-0 flex-1">
            <div className="absolute inset-x-0 top-0 z-30">{props.progress}</div>
            <div
              data-region="content"
              className={cn(
                'relative h-full overflow-y-auto',
                props.contentFillsHeight ? 'flex flex-col gap-4' : 'space-y-5',
                // A section with a height of its own can be as high as the page.
                '[&:has([data-has-height])]:flex [&:has([data-has-height])]:flex-col',
                '[&:has([data-has-height])>*:last-child]:flex [&:has([data-has-height])>*:last-child]:grow [&:has([data-has-height])>*:last-child]:flex-col',
                '[&:has([data-has-height])>[role=tabpanel]>*]:grow',
                inset,
                isNarrow ? 'py-3' : 'py-5',
              )}
            >
              {props.header}
              {props.children}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
