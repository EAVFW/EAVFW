import { useEffect, useRef } from 'react';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { followLink, moveBetweenLinks } from '@eavfw/core/kit';
import type { NavigationItem, NavigationProps } from '@eavfw/core/kit';

import { cn, insetFocusRing } from './cn';
import { Icon } from './icons';
import { Picker } from './listTools';
import { IconButton } from './ui/button';

export function Navigation(props: NavigationProps) {
  if (props.size === 'narrow') return props.isOpen ? <Overlay {...props} /> : null;
  return (
    <nav
      data-region="navigation"
      aria-label={props.label}
      className={cn(
        'flex shrink-0 flex-col border-r border-border bg-sidebar',
        props.isOpen ? 'w-64' : 'w-14 items-center',
      )}
    >
      {props.isOpen && <Content {...props} />}
      <Footer {...props} />
    </nav>
  );
}

/** Covers the page, not the top bar with the button that opened it. */
function Overlay(props: NavigationProps) {
  const { onOpenChange } = props;
  const panel = useRef<HTMLDivElement>(null);
  const opener = useRef<Element | null>(null);
  useEffect(() => {
    opener.current = document.activeElement;
    panel.current?.focus();
  }, []);
  return (
    <nav
      data-region="navigation"
      aria-label={props.label}
      className="absolute inset-0 z-40 flex"
      onKeyDown={(event) => {
        if (event.key !== 'Escape') return;
        onOpenChange(false);
        if (opener.current instanceof HTMLElement) opener.current.focus();
      }}
      onBlur={(event) => {
        // Tab has moved on to the page that is covered.
        if (event.relatedTarget?.closest('main')) onOpenChange(false);
      }}
    >
      <div
        ref={panel}
        tabIndex={-1}
        className="flex w-72 max-w-[85%] flex-col border-r border-border bg-sidebar shadow-lg outline-none"
      >
        <Content {...props} />
        <Footer {...props} />
      </div>
      <div className="flex-1 bg-overlay/50" onClick={() => onOpenChange(false)} />
    </nav>
  );
}

function Content({ logo, groups, onNavigate }: NavigationProps) {
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    list.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
  }, []);
  return (
    <>
      {logo && (
        <img
          src={logo.src}
          alt={logo.alt}
          className="mx-5 mt-4 max-h-16 object-contain object-left"
        />
      )}
      <div
        ref={list}
        onKeyDown={moveBetweenLinks}
        className="min-h-0 flex-1 space-y-5 overflow-y-auto px-3 py-4"
      >
        {groups.map((group) => (
          <section key={group.key} aria-label={group.title}>
            <h2 className="m-0 px-2.5 pb-1 text-xs font-medium text-muted-foreground">
              {group.title}
            </h2>
            <ul className="m-0 list-none space-y-0.5 p-0">
              {group.items.map((item) => (
                <li key={item.key}>
                  <ItemLink item={item} onNavigate={onNavigate} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}

function ItemLink({
  item,
  onNavigate,
}: Pick<NavigationProps, 'onNavigate'> & { item: NavigationItem }) {
  return (
    <a
      href={item.href}
      aria-current={item.isCurrent ? 'page' : undefined}
      onClick={followLink(() => onNavigate(item.href))}
      className={cn(
        'flex items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-foreground no-underline hover:bg-accent',
        item.isCurrent && 'bg-accent font-semibold text-accent-foreground',
        insetFocusRing,
      )}
    >
      {/* The same picture on every line says nothing. */}
      {item.icon !== 'entity' && <Icon name={item.icon} />}
      <span className="min-w-0 break-words">{item.title}</span>
    </a>
  );
}

function Footer({ areas, isOpen, onOpenChange, texts }: NavigationProps) {
  const Fold = isOpen ? PanelLeftClose : PanelLeftOpen;
  return (
    <div
      className={cn(
        'mt-auto flex items-center gap-2 p-3',
        isOpen ? 'justify-end border-t border-border' : 'justify-center',
      )}
    >
      {isOpen && areas && (
        <div className="min-w-0 flex-1">
          <Picker {...areas} />
        </div>
      )}
      <IconButton
        label={isOpen ? texts.collapse : texts.expand}
        aria-expanded={isOpen}
        onClick={() => onOpenChange(!isOpen)}
      >
        <Fold aria-hidden className="h-4 w-4" />
      </IconButton>
    </div>
  );
}
