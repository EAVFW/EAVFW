import { describe, expect, it, vi } from 'vitest';

import { createSession } from './session';
import type { PageContent } from './session';

const page = (entityName: string): PageContent => ({
  entityName,
  viewName: null,
  commands: [],
  header: null,
  messages: null,
  contentFillsHeight: false,
  isBusy: false,
  unsaved: null,
});

describe('createSession', () => {
  it('tells listeners until they stop listening', () => {
    const session = createSession();
    const listener = vi.fn();
    const stop = session.subscribe(listener);
    session.setNavigationOpen(false);
    stop();
    session.setNavigationOpen(true);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(session.getState().isNavigationOpen).toBe(true);
  });

  it('keeps the new page when the old one leaves late', () => {
    const session = createSession();
    const leaveFirst = session.showPage(page('first'));
    const leaveSecond = session.showPage(page('second'));
    leaveFirst();
    expect(session.getState().page?.entityName).toBe('second');
    leaveSecond();
    expect(session.getState().page).toBeNull();
  });

  it('keeps a pending message when the page changes', () => {
    const session = createSession();
    const leave = session.showPage(page('first'));
    session.setPendingMessage({ intent: 'success', title: 'Saved' });
    leave();
    session.showPage(page('second'));
    expect(session.getState().pendingMessage?.title).toBe('Saved');
  });

  it('counts running tasks and ignores a second stop', () => {
    const session = createSession();
    const stopFirst = session.startTask();
    const stopSecond = session.startTask();
    stopFirst();
    stopFirst();
    expect(session.getState().runningTasks).toBe(1);
    stopSecond();
    expect(session.getState().runningTasks).toBe(0);
  });
});
