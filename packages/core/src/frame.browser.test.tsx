import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';

import { button, isAt, navigationLink, open, PRESETS, textbox } from './testPage';

const isCurrent = (name: string) =>
  expect.element(navigationLink(name)).toHaveAttribute('aria-current', 'page');

describe.each(PRESETS)('the frame with the %s preset', (_, preset) => {
  it('marks the item for the view that is open, and links to the view', async () => {
    await open('/task?view=Late', { preset });
    await isCurrent('Late tasks');
    await expect.element(navigationLink('Tasks')).not.toHaveAttribute('aria-current');
    await navigationLink('Tasks').click();
    await isCurrent('Tasks');
    await expect.element(navigationLink('Late tasks')).not.toHaveAttribute('aria-current');
    await navigationLink('Late tasks').click();
    await isAt('/task?view=Late');
  });

  it('shows /logo.png unless the app says otherwise', async () => {
    const logo = page.getByRole('navigation').getByRole('img', { name: 'Logo' });
    const app = await open('/task', { preset, logo: undefined });
    await expect.element(logo).toHaveAttribute('src', '/logo.png');
    await app.unmount();
    await open('/task', { preset, logo: null });
    await expect.element(navigationLink('Tasks')).toBeVisible();
    await expect.element(logo).not.toBeInTheDocument();
  });

  it('warns before the window closes only while something is unsaved', async () => {
    const isStopped = () => {
      const event = new Event('beforeunload', { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    };
    await open('/task/t1', { preset });
    await expect.element(textbox('Name')).toHaveValue('Task 1');
    expect(isStopped()).toBe(false);
    await textbox('Name').fill('Renamed');
    await expect.poll(isStopped).toBe(true);
    await button('Save').click();
    await expect.element(page.getByText('Saved')).toBeVisible();
    await expect.poll(isStopped).toBe(false);
  });
});
