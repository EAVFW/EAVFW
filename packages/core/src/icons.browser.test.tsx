import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';

import type { IconDrawing } from './kit';
import { useCommand } from './hooks';
import { withTaskForm } from './testAppManifest';
import { button, open } from './testPage';

const manifest = withTaskForm({ ribbon: { send: {} } });

const Plane: IconDrawing = (props) => <svg data-testid="plane" {...props} />;
const send = (icon: string | IconDrawing) =>
  function Send() {
    useCommand({ key: 'send', label: 'Send', title: 'To everyone', icon, onRun: () => undefined });
    return null;
  };
const warn = vi.fn<(text: unknown) => void>();
const warnings = () => warn.mock.calls.filter(([text]) => String(text).includes('No icon'));

beforeEach(() => {
  warn.mockClear();
  vi.spyOn(console, 'warn').mockImplementation(warn);
});
afterEach(() => vi.restoreAllMocks());

it('draws an icon the app has added, by its name', async () => {
  const extensions = { commands: { send: send('Send') }, icons: { Send: Plane } };
  await open('/task/t1', { manifest, extensions });
  await expect.element(page.getByTestId('plane')).toBeInTheDocument();
  expect(button('Send').element()).toContainElement(page.getByTestId('plane').element());
  expect(warnings()).toEqual([]);
});

it('draws the icon a command brings itself, and says its title', async () => {
  await open('/task/t1', { manifest, extensions: { commands: { send: send(Plane) } } });
  await expect.element(button('Send')).toHaveAttribute('title', 'To everyone');
  await expect.element(button('Send')).toContainElement(page.getByTestId('plane').element());
});

it('says which icon is missing', async () => {
  await open('/task/t1', { manifest, extensions: { commands: { send: send('Send') } } });
  await expect.element(button('Send')).toBeVisible();
  await expect.poll(warnings).toEqual([['No icon is named "Send". Add it to `extensions.icons`.']]);
});
