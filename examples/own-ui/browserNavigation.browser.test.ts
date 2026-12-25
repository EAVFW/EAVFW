import type { NavigationAttempt } from '@eavfw/core';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { makeBrowserNavigation } from './browserNavigation';
import type { BrowserNavigation } from './browserNavigation';

const start = window.location.href;
const onChange = vi.fn();
const stop = vi.fn();

function open(base = '/crm'): BrowserNavigation {
  const navigation = makeBrowserNavigation(base);
  stop.mockImplementation(navigation.subscribe(onChange));
  return navigation;
}

beforeEach(() => {
  window.history.pushState(null, '', '/crm/task');
  onChange.mockReset();
});
afterEach(() => {
  stop();
  window.history.replaceState(null, '', start);
});

const inBar = () => window.location.pathname + window.location.search;
const isAt = (navigation: BrowserNavigation, address: string) =>
  expect.poll(() => [navigation.getAddress(), inBar()]).toEqual([address, `/crm${address}`]);

it('goes to a record and back with the browser, and says so', async () => {
  const navigation = open();
  navigation.navigate(navigation.recordUrl('task', 'a/1'));
  await isAt(navigation, '/task/a%2F1');
  expect(onChange).toHaveBeenCalledOnce();
  window.history.back();
  await isAt(navigation, '/task');
  expect(onChange).toHaveBeenCalledTimes(2);
});

it('writes and reads what a new record starts with', () => {
  const navigation = open();
  navigation.navigate(navigation.createUrl('task', { name: 'A & B' }));
  expect(navigation.getAddress()).toBe('/task/new?name=A+%26+B');
  expect(navigation.getParam('name')).toBe('A & B');
});

it('keeps a value in the address without asking or adding a step', () => {
  const navigation = open();
  const guard = vi.fn(() => true);
  navigation.guard(guard);
  const steps = window.history.length;
  navigation.setParam('search', 'paint');
  navigation.setParam('page', '2');
  expect(navigation.getAddress()).toBe('/task?search=paint&page=2');
  navigation.setParam('search', '');
  expect(navigation.getAddress()).toBe('/task?page=2');
  expect(window.history.length).toBe(steps);
  expect(guard).not.toHaveBeenCalled();
});

it('replaces the step it is on when asked to', async () => {
  const navigation = open();
  navigation.navigate('/crm/task/new');
  navigation.navigate('/crm/task/t1', { replace: true });
  await isAt(navigation, '/task/t1');
  navigation.back();
  await isAt(navigation, '/task');
});

it('holds a move until the user lets it go on', () => {
  const navigation = open();
  const attempts: NavigationAttempt[] = [];
  const release = navigation.guard((attempt) => attempts.push(attempt) > 0);
  navigation.navigate('/crm/task/t1');
  expect(navigation.getAddress()).toBe('/task');
  attempts[0].proceed();
  expect(navigation.getAddress()).toBe('/task/t1');
  release();
  navigation.navigate('/crm/task');
  expect(navigation.getAddress()).toBe('/task');
});

it("holds the browser's Back and Forward, as often as they are pressed", async () => {
  const navigation = open();
  navigation.navigate('/crm/task/t1');
  navigation.navigate('/crm/task/t2');
  const attempts: NavigationAttempt[] = [];
  navigation.guard((attempt) => attempts.push(attempt) > 0);

  for (const presses of [1, 2]) {
    window.history.back();
    await expect.poll(() => attempts.length).toBe(presses);
    expect(attempts[presses - 1].url).toBe('/crm/task/t1');
    await isAt(navigation, '/task/t2');
  }
  attempts[1].proceed();
  await isAt(navigation, '/task/t1');
  expect(attempts).toHaveLength(2);

  window.history.forward();
  await expect.poll(() => attempts.length).toBe(3);
  await isAt(navigation, '/task/t1');
  window.history.go(-1);
  await expect.poll(() => attempts.length).toBe(4);
  attempts[3].proceed();
  await isAt(navigation, '/task');
});

it('goes on when the guard says yes at once, and asks again the next time', async () => {
  const navigation = open();
  navigation.navigate('/crm/task/t1');
  navigation.navigate('/crm/task/t2');
  const guard = vi.fn(({ proceed }: NavigationAttempt) => {
    if (guard.mock.calls.length === 1) proceed();
    return true;
  });
  navigation.guard(guard);
  window.history.back();
  await isAt(navigation, '/task/t1');
  expect(guard).toHaveBeenCalledOnce();
  window.history.back();
  await expect.poll(() => guard.mock.calls.length).toBe(2);
  await isAt(navigation, '/task/t1');
});

it('knows its place in the history when the page is loaded again', async () => {
  open().navigate('/crm/task/t1');
  stop();
  const navigation = open();
  const attempts: NavigationAttempt[] = [];
  navigation.guard((attempt) => attempts.push(attempt) > 0);
  window.history.back();
  await expect.poll(() => attempts.length).toBe(1);
  await isAt(navigation, '/task/t1');
});
