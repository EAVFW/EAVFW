import { useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

import { useLayoutSize } from '../data/useLayoutSize';
import { useProgress } from '../data/useProgress';
import { useEav } from '../EavProvider';
import type { LayoutSize, UserInfo } from '../kit';
import { buildNavigation } from '../model/navigationModel';
import { getSignOutHref } from '../signOut';
import { useSessionState } from '../useSession';
import { LeaveGuard } from './LeaveGuard';
import { MessageArea, ToastArea } from './MessageArea';
import { SessionDialogs } from './SessionDialogs';

export interface AppFrameProps {
  children: ReactNode;
}

/** Top bar, navigation and commands around the pages. Mounted once; pages use `usePageContent`. */
export function AppFrame({ children }: AppFrameProps) {
  const { kit, texts, user, session } = useEav();
  const { page, runningTasks, isNavigationOpen } = useSessionState();
  const size = useLayoutSize();
  const [isOverlayOpen, setIsOverlayOpen] = useState(false);
  const isProgressShown = useProgress(page?.isBusy === true || runningTasks > 0);

  const isOpen = size === 'narrow' ? isOverlayOpen : isNavigationOpen;
  const setIsOpen = size === 'narrow' ? setIsOverlayOpen : session.setNavigationOpen;
  return (
    <>
      <kit.Frame
        size={size}
        topBar={<AppBar size={size} isOpen={isOpen} onOpenChange={setIsOpen} />}
        navigation={user && <AppNavigation size={size} isOpen={isOpen} onOpenChange={setIsOpen} />}
        commands={page && <PageCommands />}
        messages={
          <>
            <MessageArea />
            {page?.messages}
          </>
        }
        progress={<kit.Progress label={texts.loading} isActive={isProgressShown} />}
        header={page?.header}
        contentFillsHeight={page?.contentFillsHeight ?? false}
      >
        {children}
      </kit.Frame>
      <ToastArea />
      <SessionDialogs />
      <LeaveGuard />
    </>
  );
}

function PageCommands() {
  const { kit, texts, navigation } = useEav();
  const { page } = useSessionState();
  const words = texts.commands;
  return (
    <kit.CommandBar
      label={words.commands}
      back={{
        key: 'back',
        label: words.back,
        icon: 'back',
        isDisabled: false,
        isBusy: false,
        onRun: navigation.back,
        more: null,
      }}
      commands={page?.commands ?? []}
      texts={{ overflow: words.moreCommands }}
    />
  );
}

interface NavigationState {
  size: LayoutSize;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

function AppBar({ size, isOpen, onOpenChange }: NavigationState) {
  const { kit, model, appName, user, texts, navigation } = useEav();
  const info: UserInfo | null = user && {
    name: user.name || user.email || '',
    detail: user.name ? user.email : null,
    fullName: user.fullName ?? null,
    roles: user.roles,
    signOutHref: getSignOutHref(),
  };
  return (
    <kit.TopBar
      size={size}
      title={model.manifest.apps?.[appName]?.title ?? appName}
      titleHref={navigation.homeUrl}
      navigationToggle={
        user && {
          label: texts.toggleNavigation,
          isOpen,
          onToggle: () => onOpenChange(!isOpen),
        }
      }
      user={info}
      texts={{
        titleHint: texts.home,
        openProfile: texts.openProfile(info?.name ?? ''),
        profileTitle: texts.profile,
        signOut: texts.signOut,
        close: texts.close,
      }}
      onNavigate={navigation.navigate}
    />
  );
}

function AppNavigation({ size, isOpen, onOpenChange }: NavigationState) {
  const { kit, model, area, user, logo, texts, navigation, session } = useEav();
  const { page, area: lastArea } = useSessionState();
  const entityName = page?.entityName;
  const sitemap = useMemo(
    () => buildNavigation(model, { area, lastArea, entityName, user }),
    [model, area, lastArea, entityName, user],
  );
  useEffect(() => session.setArea(sitemap.area), [session, sitemap.area]);
  const go = (url: string) => {
    if (size === 'narrow') onOpenChange(false);
    navigation.navigate(url);
  };
  return (
    <kit.Navigation
      size={size}
      label={texts.navigation}
      logo={logo}
      groups={sitemap.groups.map(({ key, title, items }) => ({
        key,
        title,
        items: items.map((item) => ({
          key: item.key,
          title: item.title,
          href: navigation.listUrl(item.entityName, item.viewName ?? undefined),
          icon: 'entity',
          isCurrent: item.entityName === page?.entityName && item.viewName === page.viewName,
        })),
      }))}
      areas={
        sitemap.areas.length > 1
          ? {
              label: texts.area,
              isLabelHidden: true,
              options: sitemap.areas.map((key) => ({ key, label: key })),
              selectedKey: sitemap.area ?? '',
              onSelect: (key) => go(navigation.areaUrl(key)),
            }
          : null
      }
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      texts={{ expand: texts.expandNavigation, collapse: texts.collapseNavigation }}
      onNavigate={go}
    />
  );
}
