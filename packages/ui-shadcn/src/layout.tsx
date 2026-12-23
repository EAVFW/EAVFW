import { useState } from 'react';
import type { ReactNode } from 'react';
import * as TabsPrimitive from '@radix-ui/react-tabs';
import {
  CircleAlert,
  CircleCheck,
  Info,
  LoaderCircle,
  Menu,
  Search as SearchIcon,
  TriangleAlert,
} from 'lucide-react';
import { isPlainClick } from '@eavfw/core/kit';
import type { ButtonProps, MessageProps, PagerProps, ShellProps, TabsProps } from '@eavfw/core/kit';

import { cn, control, focusRing } from './cn';
import { UiButton } from './ui/button';

export function Shell({ brand, groups, menuLabel, onNavigate, children }: ShellProps) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div className="min-h-screen md:grid md:grid-cols-[15rem_minmax(0,1fr)]">
      <div className="border-b border-solid border-border bg-sidebar md:border-b-0 md:border-r">
        <div className="flex h-14 items-center justify-between px-5">
          <span className="text-base font-semibold tracking-tight">{brand}</span>
          <UiButton
            variant="ghost"
            size="icon"
            className="md:hidden"
            aria-expanded={isOpen}
            aria-label={menuLabel}
            onClick={() => setIsOpen(!isOpen)}
          >
            <Menu aria-hidden className="h-4 w-4" />
          </UiButton>
        </div>
        <nav aria-label={menuLabel} className={cn('px-3 pb-6 md:block', !isOpen && 'hidden')}>
          {groups.map((group) => (
            <div key={group.title} className="mt-3">
              <div className="px-2 pb-1 text-xs text-muted-foreground">{group.title}</div>
              {group.items.map((item) => (
                <a
                  key={item.key}
                  href={item.href}
                  aria-current={item.isCurrent ? 'page' : undefined}
                  onClick={(event) => {
                    if (!isPlainClick(event)) return;
                    event.preventDefault();
                    setIsOpen(false);
                    onNavigate(item.href);
                  }}
                  className={cn(
                    'block rounded-md px-2 py-1.5 text-sm text-foreground no-underline hover:bg-accent',
                    item.isCurrent && 'bg-accent font-medium text-accent-foreground',
                    focusRing,
                  )}
                >
                  {item.title}
                </a>
              ))}
            </div>
          ))}
        </nav>
      </div>
      <main className="min-w-0">{children}</main>
    </div>
  );
}

export function Page(props: {
  title: string;
  eyebrow?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div>
      <header className="sticky top-0 z-10 flex items-center gap-4 border-b border-solid border-border bg-background px-5 py-3 md:px-8">
        <div className="min-w-0 flex-1">
          {props.eyebrow && <p className="text-xs text-muted-foreground">{props.eyebrow}</p>}
          <h1 className="truncate text-xl font-semibold tracking-tight">{props.title}</h1>
        </div>
        {props.actions}
      </header>
      <div className="space-y-4 px-5 py-6 md:px-8">{props.children}</div>
    </div>
  );
}

export function Tabs({ items, label }: TabsProps) {
  return (
    <TabsPrimitive.Root defaultValue={items[0]?.key}>
      <TabsPrimitive.List
        aria-label={label}
        className="mb-6 flex gap-6 overflow-x-auto border-b border-solid border-border"
      >
        {items.map((item) => (
          <TabsPrimitive.Trigger
            key={item.key}
            value={item.key}
            className={cn(
              '-mb-px cursor-pointer whitespace-nowrap border-b-2 border-solid border-transparent pb-2.5 pt-1 text-sm text-muted-foreground hover:text-foreground',
              'data-[state=active]:border-primary data-[state=active]:font-medium data-[state=active]:text-foreground',
              focusRing,
            )}
          >
            {item.title}
            {item.hasErrors && (
              <CircleAlert aria-label="!" className="ml-1.5 inline h-3.5 w-3.5 text-destructive" />
            )}
          </TabsPrimitive.Trigger>
        ))}
      </TabsPrimitive.List>
      {items.map((item) => (
        <TabsPrimitive.Content key={item.key} value={item.key} className="outline-none">
          {item.content}
        </TabsPrimitive.Content>
      ))}
    </TabsPrimitive.Root>
  );
}

export function Columns({ children }: { children: ReactNode }) {
  return <div className="grid gap-x-10 gap-y-6 lg:grid-cols-2">{children}</div>;
}

export function Section({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="mb-8 max-w-xl space-y-5">
      {title && <h2 className="text-base font-semibold">{title}</h2>}
      {children}
    </section>
  );
}

export function Button({ intent = 'secondary', busy, children, onClick, disabled }: ButtonProps) {
  return (
    <UiButton
      variant={intent === 'primary' ? 'default' : 'outline'}
      onClick={onClick}
      disabled={disabled}
      aria-busy={busy}
    >
      {busy && <LoaderCircle aria-hidden className="h-4 w-4 animate-spin" />}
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

export function Message({ intent, title, children }: MessageProps) {
  const { icon: Icon, color } = MESSAGE[intent];
  return (
    <div
      role={intent === 'error' ? 'alert' : 'status'}
      className="flex max-w-3xl gap-3 rounded-md border border-solid border-border bg-card px-4 py-3 text-sm"
    >
      <Icon aria-hidden className={cn('mt-0.5 h-4 w-4 shrink-0', color)} />
      <div>
        <p className="font-medium">{title}</p>
        {children && <div className="text-muted-foreground">{children}</div>}
      </div>
    </div>
  );
}

export function Loading({ label }: { label: string }) {
  return (
    <div role="status" className="flex items-center gap-2 p-8 text-sm text-muted-foreground">
      <LoaderCircle aria-hidden className="h-4 w-4 animate-spin" />
      {label}
    </div>
  );
}

export function Search(props: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <div className="relative">
      <SearchIcon
        aria-hidden
        className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground"
      />
      <input
        type="search"
        aria-label={props.label}
        placeholder={props.label}
        value={props.value}
        onChange={(event) => props.onChange(event.target.value)}
        className={cn(control, 'h-9 pl-9')}
      />
    </div>
  );
}

export function Pager({ page, pageSize, total, onPage, texts }: PagerProps) {
  const last = Math.min((page + 1) * pageSize, total);
  return (
    <div className="flex items-center justify-end gap-2 pt-3 text-sm text-muted-foreground">
      <span className="mr-2 tabular-nums">
        {page * pageSize + 1}–{last} {texts.of} {total}
      </span>
      <UiButton variant="outline" size="sm" disabled={page === 0} onClick={() => onPage(page - 1)}>
        {texts.previous}
      </UiButton>
      <UiButton
        variant="outline"
        size="sm"
        disabled={last >= total}
        onClick={() => onPage(page + 1)}
      >
        {texts.next}
      </UiButton>
    </div>
  );
}
