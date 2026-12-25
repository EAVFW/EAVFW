import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createSession } from './session';
import type { PageContent, Session } from './session';

const page = (entityName: string): PageContent => ({
  entityName,
  recordId: null,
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

describe('a message with a time', () => {
  const show = (session: Session, timeout: number | null) =>
    session.showMessage({ key: 'a', intent: 'info', title: 'Sent', text: null, timeout });
  const count = (session: Session) => session.getState().messages.length;
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('goes away on its own, and the others stay', async () => {
    const session = createSession();
    show(session, 1000);
    session.showMessage({ key: 'b', intent: 'info', title: 'Hello', text: null, timeout: null });
    await vi.advanceTimersByTimeAsync(999);
    expect(count(session)).toBe(2);
    await vi.advanceTimersByTimeAsync(1);
    expect(session.getState().messages.map(({ key }) => key)).toEqual(['b']);
  });

  it.each([1000, null])('has its own time when it is shown again (%s)', async (timeout) => {
    const session = createSession();
    show(session, 1000);
    await vi.advanceTimersByTimeAsync(600);
    show(session, timeout);
    await vi.advanceTimersByTimeAsync(600);
    expect(count(session)).toBe(1);
    await vi.advanceTimersByTimeAsync(400);
    expect(count(session)).toBe(timeout === null ? 1 : 0);
  });
});
