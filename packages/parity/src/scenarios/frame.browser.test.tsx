import type { ManifestDefinition } from '@eavfw/manifest';

import { manifest } from '../app/manifest';
import { BOTH_KITS, describeParity } from '../harness/describeParity';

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
    waiting: BOTH_KITS,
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
    name: 'a dashboard has a place in the navigation',
    setup: { manifest: withDashboards },
    waiting: BOTH_KITS,
    run: async (user) => {
      await user.open('order');
      await user.sees('navigation', ['Work', 'Overview', 'Customers', '> Orders']);
    },
  },
]);
