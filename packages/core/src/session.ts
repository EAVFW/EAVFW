import type { ReactNode } from 'react';

import type { Command } from './kit';

/** What the current page hands to the frame above it. */
export interface PageContent {
  entityName: string;
  viewName: string | null;
  commands: Command[];
  header: ReactNode;
  messages: ReactNode;
  /** See `FrameProps`. */
  contentFillsHeight: boolean;
  isBusy: boolean;
  /** Null when nothing is lost by leaving. `save` gives false when it failed. */
  unsaved: { save: () => Promise<boolean> } | null;
}

export interface SessionState {
  page: PageContent | null;
  isNavigationOpen: boolean;
  /** The area shown last. Null before the navigation has been shown. */
  area: string | null;
  /** Work not tied to a page. Progress shows while this is above 0 or the page is busy. */
  runningTasks: number;
}

/** Lives as long as the provider. Pages write to it, the frame reads it. */
export interface Session {
  getState: () => SessionState;
  subscribe: (listener: () => void) => () => void;
  /** Returns a function that removes the page, unless another page has taken over. */
  showPage: (page: PageContent) => () => void;
  setNavigationOpen: (isOpen: boolean) => void;
  setArea: (area: string | null) => void;
  /** Returns the function to call when the work is done. */
  startTask: () => () => void;
}

export function createSession(): Session {
  let state: SessionState = {
    page: null,
    isNavigationOpen: true,
    area: null,
    runningTasks: 0,
  };
  const listeners = new Set<() => void>();
  const update = (change: Partial<SessionState>) => {
    state = { ...state, ...change };
    listeners.forEach((listener) => listener());
  };

  return {
    getState: () => state,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    showPage: (page) => {
      update({ page });
      return () => {
        if (state.page === page) update({ page: null });
      };
    },
    setNavigationOpen: (isNavigationOpen) => update({ isNavigationOpen }),
    setArea: (area) => {
      if (state.area !== area) update({ area });
    },
    startTask: () => {
      let isRunning = true;
      update({ runningTasks: state.runningTasks + 1 });
      return () => {
        if (!isRunning) return;
        isRunning = false;
        update({ runningTasks: state.runningTasks - 1 });
      };
    },
  };
}
