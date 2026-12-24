import { useState } from 'react';
import { useCommand } from '@eavfw/core';
import { beforeEach, expect, it } from 'vitest';
import { page } from 'vitest/browser';

import { testAppManifest, testRecords } from '../../packages/core/src/testAppManifest';
import { openOwnUi } from '../../packages/core/src/testOwnUi';
import { button, row, server, textbox } from '../../packages/core/src/testPage';
import { TaskApp } from './TaskApp';

/** Registered by the app for the key `archive` in a ribbon. */
function ArchiveCommand() {
  const [isDone, setIsDone] = useState(false);
  useCommand({
    key: 'archive',
    label: isDone ? 'Archived' : 'Archive',
    onRun: () => setIsDone(true),
  });
  return null;
}

beforeEach(async () => {
  server.reset({
    Tasks: Array.from({ length: 12 }, (_, index) => testRecords.task(index + 1)),
    Projects: [testRecords.project('p1', 'Garden'), testRecords.project('p2', 'Kitchen')],
  });
  await openOwnUi(<TaskApp />, testAppManifest, { commands: { archive: ArchiveCommand } });
});

const openTask = () => row('Garden').getByText('Task 1', { exact: true }).click();

it('has the columns of the view, its order, a search and pages', async () => {
  await expect.element(page.getByRole('columnheader', { name: 'Status' })).toBeVisible();
  await expect.element(row('Task 10')).toHaveTextContent('Task 1010OpenGarden');
  expect(server.lists('Tasks').at(-1)?.get('$orderby')).toBe('hours desc');
  await button('Next').click();
  await expect.element(row('Task 12')).toBeVisible();
  await page.getByRole('searchbox').fill('paint');
  await expect
    .poll(() => server.lists('Tasks').at(-1)?.get('$filter'))
    .toContain("contains(name,'paint')");
  await expect.element(page.getByText('Page 1 of 2')).toBeVisible();
});

it('shows the commands of the app', async () => {
  await button('Archive').click();
  await expect.element(button('Archived')).toBeVisible();
});

it('checks a record, says what is wrong, and sends only what has changed', async () => {
  await openTask();
  await textbox('Name').fill('');
  await button('Save').click();
  await expect.element(page.getByRole('alert')).toHaveTextContent('Fill in this field');
  expect(server.sent('PATCH')).toHaveLength(0);
  await textbox('Name').fill('Painting');
  await page.getByLabelText('Done').click();
  await page.getByLabelText('Status').selectOptions('Closed');
  await page.getByLabelText('Project Id').click();
  await page.getByLabelText('Project Id').selectOptions('Kitchen');
  await button('Save').click();
  await expect.element(page.getByRole('status')).toHaveTextContent('Saved');
  expect(server.sent('PATCH')[0].body).toEqual({
    name: 'Painting',
    done: true,
    status: 1,
    projectid: 'p2',
  });
});
