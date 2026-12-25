import { expect, it } from 'vitest';
import { page } from 'vitest/browser';

import { testRecords } from './testAppManifest';
import { makeHold } from './testHold';
import { button, open, PRESETS, row, server } from './testPage';

it.each(PRESETS)(
  'shows no other rows for a page that failed with the %s preset',
  async (_, preset) => {
    const { isOver, release } = makeHold();
    server.tables.Tasks = Array.from({ length: 30 }, (_task, index) => testRecords.task(index + 1));
    server.override = ({ url }) =>
      url.searchParams.get('$skip') === '25' ? isOver.then(() => ({ status: 503 })) : undefined;
    await open('/task', { preset: { ...preset, rowsPerPage: 25 } });
    await expect.element(row('Task 25')).toBeVisible();
    await button('Next page').click();
    await expect.element(page.getByRole('status').getByText('Loading')).toBeVisible();

    release();
    await expect.element(page.getByText('Could not load the data').first()).toBeVisible();
    await expect.element(row('Task 25')).not.toBeInTheDocument();
    await expect.element(page.getByText('0 - 0 of 30')).toBeVisible();
    await button('Previous page').click();
    await expect.element(row('Task 25')).toBeVisible();
  },
);
