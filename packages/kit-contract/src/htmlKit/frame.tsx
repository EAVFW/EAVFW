import { useEffect, useRef, useState } from 'react';
import { followLink, moveBetweenLinks } from '@eavfw/core/kit';
import type { FrameProps, NavigationProps, TopBarProps, UserInfo } from '@eavfw/core/kit';

import { Picker } from './page';
import { Icon } from './shared';

export function Frame(props: FrameProps) {
  const fills = props.contentFillsHeight;
  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {props.topBar}
      <div style={{ flex: 1, minHeight: 0, display: 'flex', position: 'relative' }}>
        {props.navigation}
        <main style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
          {props.commands}
          <div data-region="messages">{props.messages}</div>
          <div style={{ flex: 1, minHeight: 0, position: 'relative' }}>
            <div style={{ position: 'absolute', insetInline: 0, top: 0 }}>{props.progress}</div>
            <div
              data-region="content"
              style={{
                height: '100%',
                overflow: fills ? 'hidden' : 'auto',
                display: fills ? 'flex' : 'block',
                flexDirection: 'column',
              }}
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

export function TopBar({
  title,
  titleHref,
  navigationToggle,
  user,
  texts,
  onNavigate,
}: TopBarProps) {
  return (
    <header data-region="topbar" style={{ display: 'flex', gap: 8 }}>
      {navigationToggle && (
        <button
          type="button"
          aria-expanded={navigationToggle.isOpen}
          onClick={navigationToggle.onToggle}
        >
          {navigationToggle.label}
        </button>
      )}
      <a href={titleHref} title={texts.titleHint} onClick={followLink(() => onNavigate(titleHref))}>
        {title}
      </a>
      {user && <Profile user={user} texts={texts} />}
    </header>
  );
}

function Profile({ user, texts }: { user: UserInfo; texts: TopBarProps['texts'] }) {
  const [isOpen, setIsOpen] = useState(false);
  const badge = useRef<HTMLButtonElement>(null);
  const close = () => {
    setIsOpen(false);
    badge.current?.focus();
  };
  return (
    <div onKeyDown={(event) => event.key === 'Escape' && isOpen && close()}>
      <button
        ref={badge}
        type="button"
        aria-label={[texts.openProfile, user.name, user.detail].filter(Boolean).join(', ')}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
      >
        {user.name} {user.detail}
      </button>
      {isOpen && (
        <div
          role="dialog"
          aria-label={texts.profileTitle}
          style={{
            position: 'fixed',
            top: '30%',
            left: 'calc(50% - 300px)',
            width: 600,
            zIndex: 1,
          }}
        >
          <h2>{texts.profileTitle}</h2>
          <p>{user.name}</p>
          <ul>
            {user.roles.map((role) => (
              <li key={role}>{role}</li>
            ))}
          </ul>
          <a href={user.signOutHref}>{texts.signOut}</a>
          <button type="button" autoFocus onClick={close}>
            {texts.close}
          </button>
        </div>
      )}
    </div>
  );
}

export function Navigation(props: NavigationProps) {
  const { size, isOpen, onOpenChange, texts } = props;
  const isOverlay = size === 'narrow';
  if (isOverlay && !isOpen) return null;
  return (
    <nav
      data-region="navigation"
      aria-label={props.label}
      style={{ overflow: 'auto', ...(isOverlay && { position: 'absolute', inset: 0, zIndex: 1 }) }}
    >
      {isOpen && <NavigationContent {...props} />}
      <button type="button" aria-expanded={isOpen} onClick={() => onOpenChange(!isOpen)}>
        {isOpen ? texts.collapse : texts.expand}
      </button>
    </nav>
  );
}

function NavigationContent({ logo, groups, areas, onNavigate }: NavigationProps) {
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    list.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
  }, []);
  return (
    <div ref={list} onKeyDown={moveBetweenLinks}>
      {logo && <img src={logo.src} alt={logo.alt} />}
      {groups.map((group) => (
        <section key={group.key} aria-label={group.title}>
          <h2>{group.title}</h2>
          <ul>
            {group.items.map((item) => (
              <li key={item.key}>
                <a
                  href={item.href}
                  aria-current={item.isCurrent ? 'page' : undefined}
                  onClick={followLink(() => onNavigate(item.href))}
                >
                  <Icon name={item.icon} />
                  {item.title}
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {areas && <Picker {...areas} />}
    </div>
  );
}
