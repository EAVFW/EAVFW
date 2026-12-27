import type { ReactNode } from 'react';

import { wait } from './data/timers';
import type { Command, Toast } from './kit';

/** What the current page hands to the frame above it. */
export interface PageContent {
  /** Null on a dashboard. */
  entityName: string | null;
  /** Null on a list, and until a new record is saved. */
  recordId: string | null;
  viewName: string | null;
  dashboardName?: string;
  /** What the browser's tab says before the name of the app. See `useDocumentTitle`. */
  title?: string;
  commands: Command[];
  header: ReactNode;
  messages: ReactNode;
  /** See `FrameProps`. */
  contentFillsHeight: boolean;
  isBusy: boolean;
  /** Null when nothing is lost by leaving. `save` gives false when it failed. */
  unsaved: { save: () => Promise<boolean> } | null;
}

/** Stays when the page changes, until it is closed or its time is up. */
export interface SessionMessage extends Toast {
  /** Milliseconds. With one it is a short notice over the page. Null: it stays. */
  timeout: number | null;
}

/** Something the user must answer before the code that asked goes on. */
export interface Question {
  title: string;
  text: string;
  confirmLabel: string;
}

export interface OpenQuestion extends Question {
  answer: (isConfirmed: boolean) => void;
}

export interface OpenWizard {
  entityName: string;
  wizardName: string;
}

export interface SessionState {
  page: PageContent | null;
  isNavigationOpen: boolean;
  /** The area shown last. Null before the navigation has been shown. */
  area: string | null;
  /** Work not tied to a page. Progress shows while this is above 0 or the page is busy. */
  runningTasks: number;
  /** In the order they were shown. */
  messages: SessionMessage[];
  question: OpenQuestion | null;
  wizard: OpenWizard | null;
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
  /** Replaces the message with the same key, and takes it away when its time is up. */
  showMessage: (message: SessionMessage) => void;
  closeMessage: (key: string) => void;
  /** An unanswered question counts as answered with no when another is asked. */
  ask: (question: Question) => Promise<boolean>;
  setWizard: (wizard: OpenWizard | null) => void;
  /**
   * Waits for something being fetched again. A later fetch replaces one that is running, so it also
   * waits for those that begin meanwhile.
   */
  waitForNewest: (fetching: Promise<unknown>) => Promise<void>;
}

export function createSession(): Session {
  let state: SessionState = {
    page: null,
    isNavigationOpen: true,
    area: null,
    runningTasks: 0,
    messages: [],
    question: null,
    wizard: null,
  };
  let newestFetch: Promise<unknown> | null = null;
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
    showMessage: (message) => {
      // A copy, so the time of one shown earlier is not taken for the time of this.
      const shown = { ...message };
      update({ messages: [...withoutMessage(state.messages, shown.key), shown] });
      if (shown.timeout === null) return;
      void wait(shown.timeout).then(() => {
        if (state.messages.includes(shown)) {
          update({ messages: withoutMessage(state.messages, shown.key) });
        }
      });
    },
    closeMessage: (key) => update({ messages: withoutMessage(state.messages, key) }),
    ask: (question) => {
      state.question?.answer(false);
      return new Promise((resolve) => {
        const answer = (isConfirmed: boolean) => {
          update({ question: null });
          resolve(isConfirmed);
        };
        update({ question: { ...question, answer } });
      });
    },
    setWizard: (wizard) => update({ wizard }),
    waitForNewest: async (fetching) => {
      newestFetch = fetching;
      let done: Promise<unknown> | null = null;
      while (done !== newestFetch) {
        done = newestFetch;
        await done;
      }
    },
  };
}

const withoutMessage = (messages: SessionMessage[], key: string): SessionMessage[] =>
  messages.filter((message) => message.key !== key);
