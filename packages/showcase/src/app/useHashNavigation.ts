import { useMemo, useSyncExternalStore } from 'react';
import type { Navigation, NavigationAttempt } from '@eavfw/core';

type Guard = (attempt: NavigationAttempt) => boolean;

const HOME = '#/';
const getAddress = (): string => window.location.hash || HOME;
const toUrl = (address: string): URL => new URL(address.slice(1), window.location.origin);
const withQuery = (path: string, values: Record<string, string>): string => {
  const query = new URLSearchParams(values).toString();
  return query ? `${path}?${query}` : path;
};

/** Addresses after `#`, in the browser's own history, so its Back button works. */
class HashRouter {
  private address = getAddress();
  private guard: Guard | null = null;
  /** The next Back was allowed by the user. */
  private isAllowed = false;
  private readonly listeners = new Set<() => void>();

  readonly getSnapshot = (): string => this.address;

  readonly subscribe = (listener: () => void): (() => void) => {
    if (this.listeners.size === 0) window.addEventListener('popstate', this.onPop);
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
      if (this.listeners.size === 0) window.removeEventListener('popstate', this.onPop);
    };
  };

  setGuard(guard: Guard): () => void {
    this.guard = guard;
    return () => {
      if (this.guard === guard) this.guard = null;
    };
  }

  go(url: string, replace: boolean): void {
    const proceed = () => this.write(url, replace);
    if (!this.guard?.({ url, proceed })) proceed();
  }

  write(url: string, replace: boolean): void {
    window.history[replace ? 'replaceState' : 'pushState'](null, '', url);
    this.show();
  }

  private show(): void {
    this.address = getAddress();
    this.listeners.forEach((listener) => listener());
  }

  /** The browser has already moved, so holding means putting the address back on top. */
  private readonly onPop = (): void => {
    const url = getAddress();
    const proceed = () => {
      this.isAllowed = true;
      window.history.back();
    };
    const isHeld = !this.isAllowed && url !== this.address && this.guard?.({ url, proceed });
    this.isAllowed = false;
    if (isHeld) window.history.pushState(null, '', this.address);
    else this.show();
  };
}

const makeNavigation = (router: HashRouter): Navigation => ({
  homeUrl: HOME,
  areaUrl: (area) => withQuery(HOME, { area }),
  listUrl: (entity, view) => withQuery(`#/${entity}`, view ? { view } : {}),
  dashboardUrl: (dashboard) => `#/dashboards/${dashboard}`,
  recordUrl: (entity, id) => `#/${entity}/${encodeURIComponent(id)}`,
  createUrl: (entity, values = {}) => withQuery(`#/${entity}/new`, values),
  navigate: (url, { replace = false } = {}) => router.go(url, replace),
  back: () => window.history.back(),
  getParam: (name) => toUrl(router.getSnapshot()).searchParams.get(name),
  setParam: (name, value) => {
    const url = toUrl(router.getSnapshot());
    url.searchParams.set(name, value);
    router.write(`#${url.pathname}${url.search}`, true);
  },
  withStartValues: (url, getValues) => {
    const next = toUrl(url);
    const added = getValues(next.pathname.split('/')[1]);
    return withQuery(`#${next.pathname}`, { ...Object.fromEntries(next.searchParams), ...added });
  },
  guard: (handler) => router.setGuard(handler),
});

interface Address {
  entityName: string | undefined;
  recordId: string | undefined;
  viewName: string | undefined;
  dashboardName: string | undefined;
  area: string | undefined;
}

export function useHashNavigation(): { address: Address; navigation: Navigation } {
  const router = useMemo(() => new HashRouter(), []);
  const navigation = useMemo(() => makeNavigation(router), [router]);
  const url = toUrl(useSyncExternalStore(router.subscribe, router.getSnapshot));
  const [place, name] = url.pathname.split('/').slice(1).map(decodeURIComponent);
  const isDashboard = place === 'dashboards';
  const address = {
    entityName: (!isDashboard && place) || undefined,
    recordId: (!isDashboard && name) || undefined,
    dashboardName: (isDashboard && name) || undefined,
    viewName: url.searchParams.get('view') ?? undefined,
    area: url.searchParams.get('area') ?? undefined,
  };
  return { address, navigation };
}
