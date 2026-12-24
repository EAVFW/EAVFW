import * as Popover from '@radix-ui/react-popover';
import { Menu, X } from 'lucide-react';
import { followLink } from '@eavfw/core/kit';
import type { TopBarProps, UserInfo } from '@eavfw/core/kit';

import { cn, focusRing } from './cn';

import { useKitContainer } from './KitRoot';
import { IconButton } from './ui/button';
import { PopoverBox } from './ui/popover';

export function TopBar(props: TopBarProps) {
  const { size, title, titleHref, navigationToggle, user, texts, onNavigate } = props;
  return (
    <header
      data-region="topbar"
      className="flex h-14 shrink-0 items-center gap-2 border-b border-border bg-sidebar px-3"
    >
      {navigationToggle && (
        <IconButton
          label={navigationToggle.label}
          aria-expanded={navigationToggle.isOpen}
          onClick={navigationToggle.onToggle}
        >
          <Menu aria-hidden className="h-4 w-4" />
        </IconButton>
      )}
      <a
        href={titleHref}
        title={texts.titleHint}
        onClick={followLink(() => onNavigate(titleHref))}
        className={cn(
          'min-w-0 truncate rounded-sm px-1 text-base font-semibold tracking-tight text-foreground no-underline',
          focusRing,
        )}
      >
        {title}
      </a>
      {user && <Profile user={user} texts={texts} isNarrow={size === 'narrow'} />}
    </header>
  );
}

const initialsOf = (name: string): string => {
  const words = name.split(/\s+/).filter(Boolean);
  const chosen = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return chosen.map((word) => word[0].toUpperCase()).join('');
};

interface ProfileProps {
  user: UserInfo;
  texts: TopBarProps['texts'];
  isNarrow: boolean;
}

function Profile({ user, texts, isNarrow }: ProfileProps) {
  return (
    <Popover.Root>
      <Popover.Trigger
        title={texts.openProfile}
        className={cn(
          'relative ml-auto flex min-w-0 shrink-0 cursor-pointer items-center gap-2.5 rounded-md p-1 text-left hover:bg-accent',
          focusRing,
        )}
      >
        <span className="sr-only">{texts.openProfile}</span>
        <span
          aria-hidden
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground"
        >
          {initialsOf(user.name)}
        </span>
        {!isNarrow && (
          <span aria-hidden className="max-w-56 pr-1 leading-tight">
            <span className="block truncate text-sm font-medium">{user.name}</span>
            {user.detail && (
              <span className="block truncate text-xs text-muted-foreground">{user.detail}</span>
            )}
          </span>
        )}
      </Popover.Trigger>
      <Popover.Portal container={useKitContainer()}>
        <PopoverBox align="end" aria-label={texts.profileTitle} className="w-80">
          <h2 className="m-0 pr-8 text-base font-semibold">{texts.profileTitle}</h2>
          <p className="m-0 mt-3 break-words font-medium">{user.name}</p>
          {user.detail && <p className="m-0 break-words text-muted-foreground">{user.detail}</p>}
          {user.roles.length > 0 && (
            <ul className="m-0 mt-3 flex list-none flex-wrap gap-1.5 p-0">
              {user.roles.map((role) => (
                <li key={role} className="rounded-sm bg-muted px-2 py-0.5 text-xs">
                  {role}
                </li>
              ))}
            </ul>
          )}
          <a
            href={user.signOutHref}
            className={cn(
              'mt-4 flex h-9 items-center justify-center rounded-md border border-input text-sm font-medium text-foreground no-underline hover:bg-accent',
              focusRing,
            )}
          >
            {texts.signOut}
          </a>
          <Popover.Close asChild>
            <IconButton label={texts.close} className="absolute right-3 top-3">
              <X aria-hidden className="h-4 w-4" />
            </IconButton>
          </Popover.Close>
        </PopoverBox>
      </Popover.Portal>
    </Popover.Root>
  );
}
