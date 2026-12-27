import { useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

import { useDocumentTitle } from '../data/useDocumentTitle';
import { useLayoutSize } from '../data/useLayoutSize';
import { useProgress } from '../data/useProgress';
import { useEav } from '../EavProvider';
import type { LayoutSize, UserInfo } from '../kit';
import { buildNavigation } from '../model/navigationModel';
import type { SitemapItem } from '../model/navigationModel';
import type { Navigation } from '../navigation';
import { getSignOutHref } from '../signOut';
import { useSessionState } from '../useSession';
import { LeaveGuard } from './LeaveGuard';
import { MessageArea, ToastArea } from './MessageArea';
import { SessionDialogs } from './SessionDialogs';

export interface AppFrameProps {
  hasNavigation?: boolean;
  children?: ReactNode;
}

/** Top bar, navigation and commands around the pages. Mounted once; pages use `usePageContent`. */
export function AppFrame({ hasNavigation = true, children }: AppFrameProps) {
  const { kit, texts, user, session } = useEav();
  const { page, runningTasks, isNavigationOpen } = useSessionState();
  const size = useLayoutSize();
  const [isOverlayOpen, setIsOverlayOpen] = useState(false);
  const isProgressShown = useProgress(page?.isBusy === true || runningTasks > 0);

  const isOpen = size === 'narrow' ? isOverlayOpen : isNavigationOpen;
  const setIsOpen = size === 'narrow' ? setIsOverlayOpen : session.setNavigationOpen;
  const toggle = hasNavigation && user ? { isOpen, onOpenChange: setIsOpen } : null;
  return (
    <>
      <kit.Frame
        size={size}
        topBar={<AppBar size={size} toggle={toggle} />}
        navigation={toggle && <AppNavigation size={size} {...toggle} />}
        commands={page?.entityName && <PageCommands />}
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
      <PageServices />
    </>
  );
}

/** What pages count on besides the frame: short messages, dialogs, the title and the guard. */
export function PageServices() {
  useDocumentTitle();
  return (
    <>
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

interface NavigationToggle {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

interface AppBarProps {
  size: LayoutSize;
  /** Null without a navigation. */
  toggle: NavigationToggle | null;
}

function AppBar({ size, toggle }: AppBarProps) {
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
        toggle && {
          label: texts.toggleNavigation,
          isOpen: toggle.isOpen,
          onToggle: () => toggle.onOpenChange(!toggle.isOpen),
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

/** Undefined when the app has no page for it. */
function getItemUrl(navigation: Navigation, item: SitemapItem): string | undefined {
  const { entityName, viewName, dashboardName } = item;
  if (dashboardName) return navigation.dashboardUrl?.(dashboardName);
  return entityName ? navigation.listUrl(entityName, viewName ?? undefined) : undefined;
}

interface AppNavigationProps extends NavigationToggle {
  size: LayoutSize;
}

function AppNavigation({ size, isOpen, onOpenChange }: AppNavigationProps) {
  const { kit, model, area, user, logo, texts, navigation, session } = useEav();
  const { page, area: lastArea } = useSessionState();
  const { entityName, dashboardName } = page ?? {};
  const sitemap = useMemo(
    () => buildNavigation(model, { area, lastArea, entityName, dashboardName, user }),
    [model, area, lastArea, entityName, dashboardName, user],
  );
  useEffect(() => session.setArea(sitemap.area), [session, sitemap.area]);
  const isOn = (item: SitemapItem) =>
    page !== null &&
    item.entityName === page.entityName &&
    item.viewName === page.viewName &&
    item.dashboardName === page.dashboardName;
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
        items: items.flatMap((item) => {
          const href = getItemUrl(navigation, item);
          if (!href) return [];
          return { key: item.key, title: item.title, href, icon: 'entity', isCurrent: isOn(item) };
        }),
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
