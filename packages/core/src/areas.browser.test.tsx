import { expect, it } from 'vitest';
import { page } from 'vitest/browser';

import { twoAreaManifest } from './testAppManifest';
import { button, isAt, open } from './testPage';

const link = (name: string) =>
  page.getByRole('navigation').getByRole('link', { name, exact: true });

it('stays in the chosen area, and follows a record to its own', async () => {
  await open('/?area=Office', { manifest: twoAreaManifest });
  await expect.element(link('Tasks')).not.toBeInTheDocument();
  await link('Projects').click();
  await isAt('/project');
  await expect.element(link('Projects')).toHaveAttribute('aria-current', 'page');

  await page.getByRole('link', { name: 'Planner' }).click();
  await isAt('/');
  await expect.element(link('Projects')).toBeVisible();
  await expect.element(link('Tasks')).not.toBeInTheDocument();
});

it('shows the area of the page that is opened', async () => {
  await open('/task', { manifest: twoAreaManifest });
  await expect.element(link('Tasks')).toBeVisible();
  await page.getByRole('link', { name: 'Garden' }).first().click();
  await isAt('/project/p1');
  await expect.element(link('Projects')).toBeVisible();
  await expect.element(link('Tasks')).not.toBeInTheDocument();
  await button('Back').click();
  await isAt('/task');
  await expect.element(link('Tasks')).toBeVisible();
});
