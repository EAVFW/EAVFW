import { expect, it } from 'vitest';
import { page } from 'vitest/browser';

import { twoAreaManifest } from './testAppManifest';
import { button, isAt, navigationLink, open } from './testPage';

it('stays in the chosen area, and follows a record to its own', async () => {
  await open('/?area=Office', { manifest: twoAreaManifest });
  await expect.element(navigationLink('Tasks')).not.toBeInTheDocument();
  await navigationLink('Projects').click();
  await isAt('/project');
  await expect.element(navigationLink('Projects')).toHaveAttribute('aria-current', 'page');

  await page.getByRole('link', { name: 'Planner' }).click();
  await isAt('/');
  await expect.element(navigationLink('Projects')).toBeVisible();
  await expect.element(navigationLink('Tasks')).not.toBeInTheDocument();
});

it('shows the area of the page that is opened', async () => {
  await open('/task', { manifest: twoAreaManifest });
  await expect.element(navigationLink('Tasks')).toBeVisible();
  await page.getByRole('link', { name: 'Garden' }).first().click();
  await isAt('/project/p1');
  await expect.element(navigationLink('Projects')).toBeVisible();
  await expect.element(navigationLink('Tasks')).not.toBeInTheDocument();
  await button('Back').click();
  await isAt('/task');
  await expect.element(navigationLink('Tasks')).toBeVisible();
});
