import { useId } from 'react';
import * as TabsPrimitive from '@radix-ui/react-tabs';
import { cva } from 'class-variance-authority';
import { CircleAlert } from 'lucide-react';
import type {
  ColumnsProps,
  PageHeaderProps,
  SectionProps,
  StackProps,
  TabItem,
  TabsProps,
} from '@eavfw/core/kit';

import { cn, insetFocusRing } from './cn';

export function PageHeader({ title, subtitle, isTitleHidden, children }: PageHeaderProps) {
  const isEmpty = isTitleHidden && !subtitle && !children;
  return (
    <header data-region="header" className={isEmpty ? 'sr-only' : undefined}>
      <h1
        className={
          isTitleHidden
            ? 'sr-only'
            : 'm-0 break-words text-2xl font-semibold leading-tight tracking-tight'
        }
      >
        {title}
      </h1>
      {subtitle && <p className="m-0 mt-0.5 text-sm text-muted-foreground">{subtitle}</p>}
      {children && <div className="mt-3">{children}</div>}
    </header>
  );
}

export function Tabs({ idBase, label, items, selectedKey, onSelect }: TabsProps) {
  const select = (key: string) => {
    if (items.some((tab) => tab.key === key && tab.disabledHint === null)) onSelect(key);
  };
  return (
    <TabsPrimitive.Root activationMode="manual" value={selectedKey} onValueChange={select}>
      <TabsPrimitive.List
        aria-label={label}
        className="flex gap-1 overflow-x-auto border-b border-border"
      >
        {items.map((tab) => (
          <Tab key={tab.key} idBase={idBase} tab={tab} isSelected={tab.key === selectedKey} />
        ))}
      </TabsPrimitive.List>
    </TabsPrimitive.Root>
  );
}

function Tab({ idBase, tab, isSelected }: { idBase: string; tab: TabItem; isSelected: boolean }) {
  const { errorHint, disabledHint } = tab;
  return (
    <TabsPrimitive.Trigger
      id={`${idBase}-tab-${tab.key}`}
      value={tab.key}
      // The core draws the panel, and only the selected one.
      aria-controls={isSelected ? `${idBase}-panel` : undefined}
      aria-disabled={disabledHint !== null}
      title={disabledHint ?? errorHint ?? undefined}
      className={cn(
        'flex h-10 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap border-b-2 border-transparent px-3 text-sm text-muted-foreground',
        'hover:text-foreground aria-disabled:cursor-default aria-disabled:text-muted-foreground aria-disabled:opacity-60',
        'data-[state=active]:border-primary data-[state=active]:font-semibold data-[state=active]:text-foreground',
        insetFocusRing,
      )}
    >
      {tab.title}
      {errorHint && <CircleAlert aria-hidden className="h-4 w-4 text-destructive" />}
      {errorHint && <span className="sr-only">{errorHint}</span>}
    </TabsPrimitive.Trigger>
  );
}

export function Columns({ columns }: ColumnsProps) {
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,20rem),1fr))] gap-5">
      {columns.map((column) => (
        <div key={column.key} className="flex min-w-0 flex-col gap-5 [&>*:last-child]:grow">
          {column.content}
        </div>
      ))}
    </div>
  );
}

/** `--card-inset` lets a Table reach the edges of the card. */
export function Section(props: SectionProps) {
  const { title, labelledBy, toolbar, fillsHeight, css, children } = props;
  const id = useId();
  return (
    <section
      data-region="section"
      data-has-height={css?.height ? '' : undefined}
      aria-labelledby={title ? id : labelledBy}
      className={cn(
        'flex min-w-0 flex-col gap-4 overflow-clip rounded-lg border border-border bg-card p-5 [--card-inset:1.25rem] [&_[role=toolbar]]:-mx-3',
        fillsHeight && 'min-h-64 flex-1',
      )}
      style={css}
    >
      {title && (
        <h2 id={id} className="m-0 text-base font-semibold leading-tight">
          {title}
        </h2>
      )}
      {toolbar}
      {children}
    </section>
  );
}

const stackVariants = cva('flex gap-2', {
  variants: {
    direction: { row: 'flex-wrap items-center', column: 'flex-col gap-4' },
    align: { start: '', end: '', between: '', fill: 'items-start' },
  },
  compoundVariants: [
    { direction: 'row', align: 'end', className: 'justify-end' },
    { direction: 'row', align: 'between', className: 'justify-between' },
    {
      direction: 'row',
      align: 'fill',
      className: '[&>:last-child]:min-w-0 [&>:last-child]:flex-[1_1_12rem]',
    },
    { direction: 'column', align: 'start', className: 'items-start' },
    { direction: 'column', align: 'end', className: 'items-end' },
  ],
});

export function Stack({ direction, align, children }: StackProps) {
  return <div className={cn(stackVariants({ direction, align }))}>{children}</div>;
}
