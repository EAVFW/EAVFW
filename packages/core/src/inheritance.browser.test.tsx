import { describe, expect, it } from 'vitest';
import type { ManifestDefinition } from '@eavfw/manifest';
import { page } from 'vitest/browser';

import { testAppManifest } from './testAppManifest';
import { button, isAt, open, PRESETS, row, server, textbox } from './testPage';

const { entities } = testAppManifest;
const place = { tab: 'GENERAL', column: 'FIRST', section: 'A' };

/** A campaign is a project with a slogan. */
const campaign = {
  logicalName: 'campaign',
  schemaName: 'Campaign',
  collectionSchemaName: 'Campaigns',
  displayName: 'Campaign',
  pluralName: 'Campaigns',
  TPT: 'Project',
  attributes: {
    Slogan: { logicalName: 'slogan', schemaName: 'Slogan', displayName: 'Slogan', type: 'string' },
  },
  forms: {
    Main: { ...entities.Project.forms?.Main, columns: { Name: place, Slogan: place } },
  },
};

const manifest = {
  ...testAppManifest,
  entities: { ...entities, Campaign: campaign },
} as unknown as ManifestDefinition;

const seed = () => {
  server.tables.Campaigns = [{ id: 'p1', name: 'Garden', slogan: 'Grow' }];
};

describe.each(PRESETS)('an entity that extends another, with the %s preset', (_, preset) => {
  it('has the attributes and the name of both in a list without a view', async () => {
    seed();
    await open('/campaign', { manifest, preset });
    await expect.element(page.getByRole('columnheader', { name: 'Name' })).toBeVisible();
    await expect.element(page.getByRole('columnheader', { name: 'Slogan' })).toBeVisible();
    await row('Grow').getByRole('link', { name: 'Garden' }).click();
    await isAt('/campaign/p1');
  });

  it('has the fields of both on its form, and is called by the inherited name', async () => {
    seed();
    await open('/campaign/p1', { manifest, preset });
    await expect.element(page.getByRole('heading', { name: 'Garden' })).toBeVisible();
    await expect.element(textbox('Name')).toHaveValue('Garden');
    await textbox('Name').fill('Meadow');
    await textbox('Slogan').fill('Grow more');
    await button('Save').click();
    await expect
      .poll(() => server.sent('PATCH').map(({ url, body }) => [url.pathname, body]))
      .toEqual([['/api/entities/Campaigns/records/p1', { name: 'Meadow', slogan: 'Grow more' }]]);
  });

  it('shows the records that point at the entity it extends', async () => {
    seed();
    await open('/campaign/p1?tabName=TASKS', { manifest, preset });
    await expect.element(row('Task 1')).toBeVisible();
    expect(server.lists('Tasks').at(-1)?.get('$filter')).toBe('projectid eq p1');
  });
});
