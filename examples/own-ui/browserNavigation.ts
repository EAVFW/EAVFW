import { useSyncExternalStore } from 'react';
import type { Navigation, NavigationAttempt } from '@eavfw/core';

type Guard = (attempt: NavigationAttempt) => boolean;

export interface BrowserNavigation extends Navigation {
  /** The page that is shown, below `base`, e.g. `/task/42?tab=More`. */
  getAddress: () => string;
  /** Where in the history the page is. Another number for every visit, but not after `setParam`. */
  getPlace: () => number;
  /** Tells when another page is to be shown. The browser's Back is only noticed meanwhile. */
  subscribe: (listener: () => void) => () => void;
}

const readAddress = (): string => window.location.pathname + window.location.search;

/** Where in the history this page is, so a held Back can be undone. */
const readPlace = (state: unknown): number => (state as { place?: number } | null)?.place ?? 0;

const withQuery = (path: string, values: Record<string, string>): string => {
  const query = new URLSearchParams(values).toString();
  return query ? `${path}?${query}` : path;
};

/**
 * Core's addresses in the browser's own history, without a router. Make it once.
 *
 * @param base - Where the app is, e.g. `/crm`. Leave out when it has the whole site.
 */
export function makeBrowserNavigation(base = ''): BrowserNavigation {
  const listeners = new Set<() => void>();
  let guard: Guard | null = null;
  let address = readAddress();
  let place = readPlace(window.history.state);
  /** The user has said yes to the next step in the history. */
  let isAllowed = false;
  /** Runs when the browser is back where it was held. */
  let afterHold: (() => void) | null = null;
  let isMovingBack = false;

  const show = () => {
    address = readAddress();
    listeners.forEach((listener) => listener());
  };
  const replace = (url: string) => {
    window.history.replaceState({ place }, '', url);
    show();
  };

  /** The browser has already moved. Holding moves it back again. */
  const onPop = ({ state }: PopStateEvent) => {
    const next = readPlace(state);
    const steps = next - place;
    if (steps === 0) {
      isMovingBack = false;
      afterHold?.();
      afterHold = null;
      return;
    }
    const go = () => {
      isAllowed = true;
      window.history.go(steps);
    };
    const proceed = () => {
      if (isMovingBack) afterHold = go;
      else go();
    };
    isMovingBack = !isAllowed;
    if (!isAllowed && guard?.({ url: readAddress(), proceed })) {
      window.history.go(-steps);
      return;
    }
    isAllowed = false;
    isMovingBack = false;
    afterHold = null;
    place = next;
    show();
  };

  return {
    homeUrl: `${base}/`,
    areaUrl: (area) => withQuery(`${base}/`, { area }),
    listUrl: (entity, view) => withQuery(`${base}/${entity}`, view ? { view } : {}),
    recordUrl: (entity, id) => `${base}/${entity}/${encodeURIComponent(id)}`,
    createUrl: (entity, defaults = {}) => withQuery(`${base}/${entity}/new`, defaults),
    navigate: (url, options) => {
      const proceed = () => {
        if (options?.replace) return replace(url);
        place += 1;
        window.history.pushState({ place }, '', url);
        window.scrollTo(0, 0);
        show();
      };
      if (!guard?.({ url, proceed })) proceed();
    },
    back: () => window.history.back(),
    getParam: (name) => new URL(address, window.location.origin).searchParams.get(name),
    setParam: (name, value) => {
      const { pathname, searchParams } = new URL(address, window.location.origin);
      if (value) searchParams.set(name, value);
      else searchParams.delete(name);
      replace(withQuery(pathname, Object.fromEntries(searchParams)));
    },
    guard: (handler) => {
      guard = handler;
      return () => {
        if (guard === handler) guard = null;
      };
    },
    getAddress: () => address.slice(base.length),
    getPlace: () => place,
    subscribe: (listener) => {
      if (listeners.size === 0) window.addEventListener('popstate', onPop);
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) window.removeEventListener('popstate', onPop);
      };
    },
  };
}

/** The parts of the address that is shown: `/task/42` gives `['task', '42']`. */
export function usePath({ subscribe, getAddress }: BrowserNavigation): string[] {
  const [path] = useSyncExternalStore(subscribe, getAddress).split('?');
  return path.split('/').filter(Boolean).map(decodeURIComponent);
}

/** As the `key` of a page it makes a link to the page that is open begin all over. */
export const usePlace = ({ subscribe, getPlace }: BrowserNavigation): number =>
  useSyncExternalStore(subscribe, getPlace);
