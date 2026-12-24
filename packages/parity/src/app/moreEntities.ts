import type { IRecord, ManifestDefinition } from '@eavfw/manifest';

import { attribute, attributes, defineEntity, lookup, place, tab } from './defineEntity';
import type { EntityEntry } from './defineEntity';
import { manifest } from './manifest';
import { makeTables } from './tables';

export const withEntities = (entities: Record<string, EntityEntry>): ManifestDefinition => ({
  ...manifest,
  entities: { ...manifest.entities, ...entities },
});

const about = {
  type: 'polylookup',
  inline: true,
  name: 'About',
  referenceType: 'Customer',
  referenceTypes: ['Customer', 'Order'],
};

/** Notes, about a customer or an order. */
export const withNotes = {
  manifest: withEntities({
    Note: defineEntity('Note', 'Notes', {
      attributes: attributes(
        attribute('About', about, { schemaName: 'AboutId', logicalName: 'aboutid' }),
        lookup('Customer', 'Customer'),
        lookup('Order', 'Order'),
      ),
      views: { All: { columns: { Name: {}, About: {} } } },
      forms: {
        Main: {
          type: 'Main',
          name: 'Main',
          layout: { tabs: { GENERAL: tab('General', 'LEFT') } },
          columns: { Name: place('GENERAL'), About: place('GENERAL') },
        },
      },
    }),
  }),
  tables: {
    ...makeTables(),
    Notes: [
      { id: 'n1', name: 'Call back', customerid: 'c1', aboutid: 'c1' },
      { id: 'n2', name: 'Order more', orderid: 'o2', aboutid: 'o2' },
    ] as unknown as IRecord[],
  },
};
