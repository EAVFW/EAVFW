import type { ManifestDefinition } from '@eavfw/manifest';

import { changeEntity, withForm } from '../app/changeEntity';
import { place, tab } from '../app/defineEntity';
import { manifest } from '../app/manifest';
import { placePanel } from '../extensions/panels';
import { describeParity } from '../harness/describeParity';

const withDashboards = {
  ...manifest,
  dashboards: {
    Overview: {
      displayName: 'Overview',
      sitemap: { app: 'Workshop', area: 'Shop', group: 'Work' },
    },
  },
} as unknown as ManifestDefinition;

describeParity([
  {
    name: 'the arrow keys move between the items of the navigation',
    run: async (user) => {
      await user.open('customer');
      await user.follow('Customers');
      await user.sees('focused', 'Customers');
      await user.keys('{ArrowDown}');
      await user.sees('focused', 'Orders');
      await user.keys('{ArrowDown}');
      await user.sees('focused', 'Customers');
      await user.keys('{ArrowUp}');
      await user.sees('focused', 'Orders');
    },
  },
  {
    name: 'code of the app knows which app, area and record it is on',
    setup: {
      ...placePanel,
      manifest: changeEntity(
        'Customer',
        withForm({
          layout: {
            tabs: { GENERAL: tab('General', 'LEFT'), PLACE: { title: 'Place', control: 'Place' } },
          },
          columns: { Name: place('GENERAL') },
        }),
      ),
    },
    run: async (user) => {
      await user.open('customer/c1');
      await user.openTab('Place');
      await user.seesText('Workshop / Shop / customer / c1');
    },
  },
  {
    name: 'a dashboard has a place in the navigation',
    setup: { manifest: withDashboards },
    run: async (user) => {
      await user.open('order');
      await user.sees('navigation', ['Work', 'Overview', 'Customers', '> Orders']);
    },
  },
]);
