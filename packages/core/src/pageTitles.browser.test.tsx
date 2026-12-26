import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';

import { isAt, navigationLink, open, textbox } from './testPage';

const titleIs = (title: string) => expect.poll(() => document.title).toBe(title);

describe('the title in the tab of the browser', () => {
  beforeEach(() => {
    const own = document.title;
    document.title = '';
    return () => {
      document.title = own;
    };
  });

  it('is the page and the app, and follows the page', async () => {
    await open('/task');
    await titleIs('Tasks – Planner');
    await page.getByRole('link', { name: 'Task 1' }).click();
    await expect.element(textbox('Name')).toHaveValue('Task 1');
    await titleIs('Task 1 – Planner');
    await navigationLink('Projects').click();
    await titleIs('Projects – Planner');
  });

  it('is left alone when the app has one', async () => {
    document.title = 'My own';
    await open('/task');
    await expect.element(page.getByRole('table')).toBeVisible();
    expect(document.title).toBe('My own');
  });
});

describe('an address to an entity that is not in the manifest', () => {
  it.each(['/gone', '/gone/g1', '/gone/new'])(
    '%s gives a message in the frame',
    async (address) => {
      await open(address);
      await expect.element(page.getByText('It is not there any more')).toBeVisible();
      await navigationLink('Projects').click();
      await isAt('/project');
      await expect.element(page.getByRole('table')).toBeVisible();
    },
  );
});
